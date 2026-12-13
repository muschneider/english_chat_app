import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { ModelMessage } from "ai";
import { db } from "@/lib/db";
import {
  conversationContexts,
  sessions,
  messages,
  users,
  userMemories,
} from "@/lib/db/schema";
import type { MessageRow, SessionRow, UserRow } from "@/lib/db/schema";
import {
  generateBriefPersonaDetails,
  generatePersonaDetails,
  generateTeacherPanels,
  streamTeacherChat,
} from "@/lib/ai/teacher";
import type { CEFRLevel, MemoryUpdate, PersonaTurn } from "@/lib/ai/schema";
import type { LearnerProfile, PersonaRequest, TurnContext } from "@/lib/ai/prompt";
import {
  buildBriefPersona,
  buildPersona,
  fallbackBriefPersonaDetails,
  fallbackPersonaDetails,
  rollPersonaSeed,
  toSceneView,
  type Persona,
  type PersonaBrief,
} from "@/lib/ai/persona";
import type { SceneView } from "@/lib/scene";
import { getLanguage } from "@/lib/languages";
import { describeGap, type Daypart, type Weekday } from "@/lib/time";

const HISTORY_LIMIT = 24;
/**
 * How much transcript the panels call sees. It needs far less than the chat:
 * the correction judges exactly one named message and the suggestions answer
 * exactly one reply. Trimming it measured ~1 s faster with identical accuracy.
 */
const PANELS_HISTORY_LIMIT = 8;
/** Cap on how many durable facts about the learner go into each prompt. */
const MEMORY_LIMIT = 80;
/** How many of the learner's past personas a new one is kept different from. */
const RECENT_PERSONAS = 20;

export interface ClientMessage {
  id: string;
  role: "teacher" | "user";
  content: string;
  payload: PersonaTurn | null;
  createdAt: string;
}

/** A conversation as the client sees it: only what the scene card may show. */
export interface ClientSession {
  id: string;
  scene: SceneView;
}

function toClientMessage(row: MessageRow): ClientMessage {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    payload: (row.payload as PersonaTurn | null) ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function toHistory(rows: MessageRow[]): ModelMessage[] {
  return rows.map((row) => ({
    role: row.role === "teacher" ? "assistant" : "user",
    content: row.content,
  }));
}

function toProfile(user: UserRow): LearnerProfile {
  return {
    name: user.name,
    // The human label ("Português (Brasil)"), not the ISO code: the model is
    // reading prose, and it also lets it anticipate L1 transfer errors.
    nativeLanguage: getLanguage(user.nativeLanguage).label,
  };
}

/**
 * Only conversations with a persona can be shown or continued. Conversations
 * from before random personas have none and are simply never resumed — the
 * learner gets a new person instead.
 */
function withPersona(
  session: SessionRow | undefined,
): (SessionRow & { persona: Persona }) | null {
  return session?.persona ? (session as SessionRow & { persona: Persona }) : null;
}

/**
 * Everything a turn needs from the database, fetched in ONE round-trip.
 *
 * Neon's HTTP driver is stateless: every `await db.select()` is its own HTTPS
 * request (~135 ms), and `Promise.all` does NOT help (the driver serialises
 * them anyway). `db.batch()` sends all the statements in a single request.
 *
 * Returns null when the conversation doesn't exist, isn't owned by `userId`, or
 * has no persona — the ownership check lives in the WHERE clause, so batching
 * stays safe.
 */
async function loadTurnInputs(sessionId: string, userId: string) {
  const [sessionRows, userRows, memories, recentDesc] = await db.batch([
    db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId))),
    db.select().from(users).where(eq(users.id, userId)),
    db
      .select()
      .from(userMemories)
      .where(eq(userMemories.userId, userId))
      .orderBy(desc(userMemories.updatedAt))
      .limit(MEMORY_LIMIT),
    db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(desc(messages.createdAt))
      .limit(HISTORY_LIMIT),
  ]);

  const session = withPersona(sessionRows[0]);
  const user = userRows[0];
  if (!session || !user) return null;

  // The transcript comes back newest-first (so LIMIT keeps the RECENT window);
  // the model needs it chronological.
  const recentRows = [...recentDesc].reverse();

  return {
    persona: session.persona,
    user,
    memories,
    profile: toProfile(user),
    history: toHistory(recentRows),
    // Measured BEFORE this turn's message is appended, so it describes the
    // silence the learner is breaking right now.
    gap: gapSinceLastUserMessage(recentRows),
    // Until the persona has said something, their reply has to introduce them.
    firstReply: !recentRows.some((row) => row.role === "teacher"),
  };
}

/**
 * How long since the learner last spoke, in plain English ("3 days"), or null
 * when it's just a normal back-and-forth pause.
 */
function gapSinceLastUserMessage(rows: MessageRow[]): string | null {
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].role === "user") return describeGap(rows[i].createdAt);
  }
  return null;
}

/**
 * Persist durable facts picked up this turn. Keyed by (userId, key) so a
 * changed fact (e.g. moved city) overwrites the previous value instead of
 * piling up duplicates.
 */
async function upsertUserMemories(userId: string, updates: MemoryUpdate[]) {
  for (const update of updates) {
    const key = update.key.trim().slice(0, 64);
    const fact = update.fact.trim().slice(0, 500);
    if (!key || !fact) continue;

    await db
      .insert(userMemories)
      .values({ userId, key, fact, category: update.category })
      .onConflictDoUpdate({
        target: [userMemories.userId, userMemories.key],
        set: { fact, category: update.category, updatedAt: new Date() },
      });
  }
}

export interface CreateSessionOptions {
  /** The learner's LOCAL part of the day: the scene happens when they are. */
  daypart?: Daypart;
  /** The learner's LOCAL weekday. */
  weekday?: Weekday;
  /**
   * One of the learner's conversation contexts (lib/contexts.ts): the persona
   * is written from it. Absent: Random.
   */
  contextId?: string;
}

/**
 * Start a new conversation with a new person.
 *
 * Nobody says anything yet: the learner speaks first, from the scene. So this
 * only invents the persona — rolled in code, written by the model (see
 * lib/ai/persona.ts) — and stores it on the conversation. From a context, the
 * model writes the persona from the learner's brief instead, and the roll only
 * fills what the brief leaves open.
 *
 * Null when `contextId` isn't one of the learner's contexts.
 */
export async function createSession(
  userId: string,
  options: CreateSessionOptions = {},
): Promise<{ session: ClientSession } | null> {
  const [userRows, recentRows, contextRows] = await db.batch([
    db.select().from(users).where(eq(users.id, userId)),
    db
      .select({ persona: sessions.persona })
      .from(sessions)
      .where(and(eq(sessions.userId, userId), isNotNull(sessions.persona)))
      .orderBy(desc(sessions.createdAt))
      .limit(RECENT_PERSONAS),
    // Random asks for no context: `false` keeps it in the same round-trip
    // without a second shape of batch.
    db
      .select({ name: conversationContexts.name, prompt: conversationContexts.prompt })
      .from(conversationContexts)
      .where(
        options.contextId
          ? and(
              eq(conversationContexts.id, options.contextId),
              eq(conversationContexts.userId, userId),
            )
          : sql`false`,
      ),
  ]);
  const user = userRows[0];
  if (!user) throw new Error("User not found for new session.");
  const context = contextRows[0];
  if (options.contextId && !context) return null;
  const recent = recentRows.flatMap((row) => (row.persona ? [row.persona] : []));

  const request: PersonaRequest = {
    seed: rollPersonaSeed({ daypart: options.daypart, recent }),
    level: user.englishLevel,
    daypart: options.daypart,
    weekday: options.weekday,
  };
  const persona = context
    ? await writeBriefPersona(request, { label: context.name, text: context.prompt })
    : await writeRandomPersona(request);

  const [session] = await db
    .insert(sessions)
    .values({
      userId,
      title: persona.place.label,
      currentLevel: user.englishLevel,
      persona,
    })
    .returning();

  return { session: { id: session.id, scene: toSceneView(persona) } };
}

/** A Random persona: the model writes the story around the roll. */
async function writeRandomPersona(request: PersonaRequest): Promise<Persona> {
  const details = await generatePersonaDetails(request).catch((error: unknown) => {
    // Non-fatal by design: a learner who pressed "Nova" gets a plainer person,
    // built from the roll alone, rather than an error.
    console.error("[persona] generation failed, using the roll alone", error);
    return fallbackPersonaDetails(request.seed);
  });
  return buildPersona(request.seed, details);
}

/** A persona from one of the learner's contexts: the brief decides, the roll fills in. */
async function writeBriefPersona(request: PersonaRequest, brief: PersonaBrief): Promise<Persona> {
  const details = await generateBriefPersonaDetails({ ...request, brief: brief.text }).catch(
    (error: unknown) => {
      // Non-fatal for the same reason. The sheet then knows nothing of the
      // brief, but the chat still gets the brief itself on every turn.
      console.error("[persona] generation from a brief failed, using the roll alone", error);
      return fallbackBriefPersonaDetails(request.seed);
    },
  );
  return buildBriefPersona(request.seed, details, brief);
}

/** Load one of the learner's conversations and its full transcript. */
export async function getSession(
  sessionId: string,
  userId: string,
): Promise<{ session: ClientSession; messages: ClientMessage[] } | null> {
  const [row] = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.id, sessionId),
        eq(sessions.userId, userId),
        isNotNull(sessions.persona),
      ),
    );
  return loadTranscript(withPersona(row));
}

/**
 * The learner's most recently active conversation with its full transcript.
 * Used on cold boot (no localStorage hint), so the same conversation follows
 * the learner across devices. Null when they have none to resume.
 */
export async function getLatestSessionForUser(
  userId: string,
): Promise<{ session: ClientSession; messages: ClientMessage[] } | null> {
  const [row] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), isNotNull(sessions.persona)))
    .orderBy(desc(sessions.updatedAt))
    .limit(1);
  return loadTranscript(withPersona(row));
}

/**
 * One of the persona's lines and who said it, for its voice (/api/speech).
 * Null unless the message is a reply in one of `userId`'s conversations — the
 * ownership check lives in the WHERE clause.
 */
export async function getPersonaLine(
  messageId: string,
  userId: string,
): Promise<{ text: string; persona: Persona } | null> {
  const [row] = await db
    .select({ content: messages.content, persona: sessions.persona })
    .from(messages)
    .innerJoin(sessions, eq(sessions.id, messages.sessionId))
    .where(
      and(
        eq(messages.id, messageId),
        eq(messages.role, "teacher"),
        eq(sessions.userId, userId),
        isNotNull(sessions.persona),
      ),
    )
    .limit(1);
  return row?.persona ? { text: row.content, persona: row.persona } : null;
}

async function loadTranscript(
  session: (SessionRow & { persona: Persona }) | null,
): Promise<{ session: ClientSession; messages: ClientMessage[] } | null> {
  if (!session) return null;
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, session.id))
    .orderBy(asc(messages.createdAt));
  return {
    session: { id: session.id, scene: toSceneView(session.persona) },
    messages: rows.map(toClientMessage),
  };
}

// ---------------------------------------------------------------------------
// A turn, streamed (NDJSON over POST /api/chat). The events are documented in
// lib/ai/chat-stream.ts, which the client reads them with.
//
// Behind them are two model calls, one after the other: the persona's reply,
// streamed as free text (that's what `partial` carries), then the correction
// and the suggestions as one JSON object, which only arrive with `done`. The
// reply reaches the screen without waiting for any JSON to be decided, and is
// saved the moment it's complete (`reviewing`), so its voice can start while
// the panels are being written.
// ---------------------------------------------------------------------------

export interface AdvanceArgs {
  sessionId: string;
  userId: string;
  message: string;
  /** The learner's LOCAL part of the day. */
  daypart?: Daypart;
  /** The learner's LOCAL weekday. */
  weekday?: Weekday;
  /** They said it into the microphone: `message` is a transcript. */
  spoken?: boolean;
}

function ndjsonLine(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value) + "\n");
}

/**
 * The learner said something: persist it, stream the persona's reply and
 * persist that, then write the correction and the suggestions around it and
 * add them to the reply.
 *
 * Returns a streamed `Response` (NDJSON). Returns `null` only when the
 * conversation can't be found or the message is empty, in which case the
 * caller answers with a plain JSON error itself.
 */
export async function advanceConversationStream(
  args: AdvanceArgs,
): Promise<Response | null> {
  const { sessionId, userId } = args;

  const text = args.message.trim();
  if (!text) return null;

  const inputs = await loadTurnInputs(sessionId, userId);
  if (!inputs) return null;
  const { persona, user, profile, memories, history, gap, firstReply } = inputs;
  // The level in the learner's settings, read fresh every turn: it's the one
  // they chose, and changing it takes effect on their very next message.
  const level: CEFRLevel = user.englishLevel;

  // Persist the learner's message immediately so it is never lost.
  const [userRow] = await db
    .insert(messages)
    .values({ sessionId, role: "user", content: text })
    .returning();

  history.push({ role: "user", content: text });

  const context: TurnContext = {
    level,
    daypart: args.daypart,
    weekday: args.weekday,
    gap,
    firstReply,
    learnerMessage: text,
    spoken: args.spoken,
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(
          ndjsonLine({ type: "userMessage", userMessage: toClientMessage(userRow) }),
        );

        // 1. The persona's reply, streamed. This is the only wait the learner
        //    really feels.
        let conversation = "";
        await streamTeacherChat({ persona, history, context }, (delta) => {
          conversation += delta;
          controller.enqueue(ndjsonLine({ type: "partial", partial: { conversation } }));
        });
        conversation = conversation.trim();
        if (!conversation) throw new Error("The model returned an empty reply.");

        // Saved as soon as it's complete, before its panels: the client needs
        // its id to ask for its voice (/api/speech), which then plays while the
        // panels are written. If the panels never come, the reply the learner
        // has already read and heard still stands.
        const [replyRow] = await db
          .insert(messages)
          .values({ sessionId, role: "teacher", content: conversation })
          .returning();
        controller.enqueue(
          ndjsonLine({ type: "reviewing", teacherMessage: toClientMessage(replyRow) }),
        );

        // 2. The correction and the suggestions, once the reply exists — the
        //    suggestions are ways to answer it.
        const panels = await generateTeacherPanels({
          profile,
          memories,
          history: history.slice(-PANELS_HISTORY_LIMIT),
          context: { ...context, personaReply: conversation, brief: persona.brief },
        }).catch((error: unknown) => {
          // Non-fatal by design. The learner has already read the reply on
          // screen; losing the correction for one turn is a far smaller failure
          // than throwing away a message they just read.
          console.error("[chat stream] panels failed, degrading", error);
          return null;
        });

        const turn: PersonaTurn = {
          conversation,
          level,
          learnerMessage: text,
          ...(args.spoken ? { learnerSpoke: true } : {}),
          feedback: panels?.feedback ?? null,
          suggestions: panels?.suggestions ?? null,
          memoryUpdates: panels?.memoryUpdates ?? [],
        };

        const [teacherRow] = await db
          .update(messages)
          .set({ payload: turn })
          .where(eq(messages.id, replyRow.id))
          .returning();
        await upsertUserMemories(userId, turn.memoryUpdates);
        await db
          .update(sessions)
          .set({ updatedAt: new Date() })
          .where(eq(sessions.id, sessionId));

        controller.enqueue(
          ndjsonLine({
            type: "done",
            turn,
            teacherMessage: toClientMessage(teacherRow),
            level,
          }),
        );
        controller.close();
      } catch (error) {
        console.error("[chat stream]", error);
        try {
          controller.enqueue(
            ndjsonLine({
              type: "error",
              error: "Could not get a reply. Please try again.",
            }),
          );
        } finally {
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
