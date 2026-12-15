import { and, asc, desc, eq, isNotNull, sql, type SQLWrapper } from "drizzle-orm";
import type { ModelMessage } from "ai";
import { db } from "@/lib/db";
import {
  conversationContexts,
  sessions,
  messages,
  users,
  userMemories,
} from "@/lib/db/schema";
import type { MessageRow, SessionRow, UserMemoryRow, UserRow } from "@/lib/db/schema";
import { currentUserQuery, sessionUserId } from "@/lib/auth/session";
import type { ConversationContextView } from "@/lib/contexts";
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
import { rollVoice } from "@/lib/ai/voice";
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

/** Everything a turn needs from the database. */
export interface TurnInputs {
  sessionId: string;
  user: UserRow;
  persona: Persona;
  memories: UserMemoryRow[];
  profile: LearnerProfile;
  /** The recent transcript, oldest first. */
  history: ModelMessage[];
  gap: string | null;
  firstReply: boolean;
}

/**
 * Who is asking, and everything their turn needs from the database — fetched
 * in ONE round-trip.
 *
 * Neon's HTTP driver is stateless: every `await db.select()` is its own HTTPS
 * request (~135 ms), and `Promise.all` does NOT help (the driver serialises
 * them anyway). `db.batch()` sends all the statements in a single request —
 * the user's own lookup by their session cookie included (`currentUserQuery`),
 * so the route doesn't wait for it before asking for the rest.
 *
 * `user` is null when the token logs no one in. `inputs` is null then too, and
 * when the conversation doesn't exist, isn't theirs, or has no persona: every
 * query is scoped to the token's user in its WHERE clause, so batching stays
 * safe. Whether the user may converse at all is the caller's to check.
 */
export async function loadTurn(
  sessionId: string,
  tokenHash: string,
): Promise<{ user: UserRow | null; inputs: TurnInputs | null }> {
  const userId = sessionUserId(tokenHash);
  const [userRows, sessionRows, memories, recentDesc] = await db.batch([
    currentUserQuery(tokenHash),
    db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId))),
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

  const user = userRows[0]?.user ?? null;
  const session = withPersona(sessionRows[0]);
  if (!user || !session) return { user, inputs: null };

  // The transcript comes back newest-first (so LIMIT keeps the RECENT window);
  // the model needs it chronological.
  const recentRows = [...recentDesc].reverse();

  return {
    user,
    inputs: {
      sessionId,
      user,
      persona: session.persona,
      memories,
      profile: toProfile(user),
      history: toHistory(recentRows),
      // Measured BEFORE this turn's message is appended, so it describes the
      // silence the learner is breaking right now.
      gap: gapSinceLastUserMessage(recentRows),
      // Until the persona has said something, their reply has to introduce them.
      firstReply: !recentRows.some((row) => row.role === "teacher"),
    },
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
 * The statements that persist the durable facts picked up this turn, for the
 * turn's closing batch. Keyed by (userId, key) so a changed fact (e.g. moved
 * city) overwrites the previous value instead of piling up duplicates — one
 * statement each, so a key the model wrote twice simply ends on the last.
 */
function memoryUpserts(userId: string, updates: MemoryUpdate[]) {
  return updates.flatMap((update) => {
    const key = update.key.trim().slice(0, 64);
    const fact = update.fact.trim().slice(0, 500);
    if (!key || !fact) return [];
    return [
      db
        .insert(userMemories)
        .values({ userId, key, fact, category: update.category })
        .onConflictDoUpdate({
          target: [userMemories.userId, userMemories.key],
          set: { fact, category: update.category, updatedAt: new Date() },
        }),
    ];
  });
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
 * lib/ai/persona.ts), given a voice of their gender (lib/ai/voice.ts) — and
 * stores it on the conversation. From a context, the model writes the persona
 * from the learner's brief instead, and the roll only fills what the brief
 * leaves open.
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
  const written = context
    ? await writeBriefPersona(request, { label: context.name, text: context.prompt })
    : await writeRandomPersona(request);
  // Drawn once the gender is final: a brief can change the rolled one.
  const persona: Persona = { ...written, voice: rollVoice(written.gender, recent) };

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

/** A conversation as the chat opens it: the scene, and the whole transcript. */
export interface OpenConversation {
  session: ClientSession;
  messages: ClientMessage[];
}

/**
 * The statements that load one conversation and its whole transcript, for a
 * batch: `sessionId` is a plain id or a subquery that picks one.
 *
 * Only the conversation's statement is scoped to its owner; the transcript is
 * thrown away by `toOpenConversation` unless that one came back.
 */
function conversationQueries(sessionId: string | SQLWrapper, userId: string | SQLWrapper) {
  return [
    db
      .select()
      .from(sessions)
      .where(
        and(eq(sessions.id, sessionId), eq(sessions.userId, userId), isNotNull(sessions.persona)),
      ),
    db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(asc(messages.createdAt)),
  ] as const;
}

/**
 * What `conversationQueries` returned, for the client. Null without a
 * conversation, or when the transcript is another one's: a subquery that picks
 * the most recent conversation runs once per statement, and a turn finishing
 * on another device in between can move another one to the top.
 */
function toOpenConversation(
  sessionRows: SessionRow[],
  messageRows: MessageRow[],
): OpenConversation | null {
  const session = withPersona(sessionRows[0]);
  if (!session || messageRows.some((row) => row.sessionId !== session.id)) return null;
  return {
    session: { id: session.id, scene: toSceneView(session.persona) },
    messages: messageRows.map(toClientMessage),
  };
}

/**
 * The learner's most recently active conversation, as a subquery — or the one
 * this device had open (`pinnedId`, lib/conversation-pin.ts) while it is still
 * one of theirs.
 */
function openingSessionId(userId: string | SQLWrapper, pinnedId: string | null): SQLWrapper {
  const theirs = and(eq(sessions.userId, userId), isNotNull(sessions.persona));
  const latest = db
    .select({ id: sessions.id })
    .from(sessions)
    .where(theirs)
    .orderBy(desc(sessions.updatedAt))
    .limit(1);
  if (!pinnedId) return latest;
  const pinned = db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.id, pinnedId), theirs));
  return sql`coalesce(${pinned}, ${latest})`;
}

/** Load one of the learner's conversations and its full transcript, in one round-trip. */
export async function getSession(
  sessionId: string,
  userId: string,
): Promise<OpenConversation | null> {
  const [sessionRows, messageRows] = await db.batch(conversationQueries(sessionId, userId));
  return toOpenConversation(sessionRows, messageRows);
}

/**
 * The learner's most recently active conversation with its full transcript,
 * in one round-trip. Null when they have none to resume.
 */
export async function getLatestSessionForUser(userId: string): Promise<OpenConversation | null> {
  const [sessionRows, messageRows] = await db.batch(
    conversationQueries(openingSessionId(userId, null), userId),
  );
  return (
    toOpenConversation(sessionRows, messageRows) ??
    (sessionRows[0] ? getSession(sessionRows[0].id, userId) : null)
  );
}

/**
 * Everything /app opens with — and who is asking — in ONE round-trip: the
 * learner, their contexts for "+ Nova", and the conversation to show with its
 * whole transcript. That is the one this device had open (`pinnedId`), or
 * else their most recently active one, which is what makes the chat follow
 * the learner across devices. `conversation` is null when they have none to
 * resume; `pinned` says whether it's the one the device had open.
 *
 * Every query is scoped to the user the session token logs in. Whether they
 * may use the app at all is the caller's to check.
 */
export async function loadChatScreen(
  tokenHash: string,
  pinnedId: string | null,
): Promise<{
  user: UserRow | null;
  contexts: ConversationContextView[];
  conversation: OpenConversation | null;
  pinned: boolean;
}> {
  const userId = sessionUserId(tokenHash);
  const [userRows, contexts, sessionRows, messageRows] = await db.batch([
    currentUserQuery(tokenHash),
    db
      .select({
        id: conversationContexts.id,
        name: conversationContexts.name,
        prompt: conversationContexts.prompt,
      })
      .from(conversationContexts)
      .where(eq(conversationContexts.userId, userId))
      .orderBy(asc(conversationContexts.createdAt)),
    ...conversationQueries(openingSessionId(userId, pinnedId), userId),
  ]);
  let conversation = toOpenConversation(sessionRows, messageRows);
  // Picked the most recent one twice, and got two different ones: ask again,
  // by the id the scene came with.
  if (!conversation && sessionRows[0] && userRows[0]) {
    conversation = await getSession(sessionRows[0].id, userRows[0].user.id);
  }
  return {
    user: userRows[0]?.user ?? null,
    contexts,
    conversation,
    pinned: conversation !== null && conversation.session.id === pinnedId,
  };
}

/**
 * One of the persona's lines and who said it, for its voice (/api/speech) —
 * and who is asking for it, in the same round-trip: the voice starts that much
 * sooner. `line` is null unless the message is a reply in one of that user's
 * conversations; the ownership check lives in the WHERE clause.
 */
export async function getPersonaLine(
  messageId: string,
  tokenHash: string,
): Promise<{ user: UserRow | null; line: { text: string; persona: Persona } | null }> {
  const [userRows, lineRows] = await db.batch([
    currentUserQuery(tokenHash),
    db
      .select({ content: messages.content, persona: sessions.persona })
      .from(messages)
      .innerJoin(sessions, eq(sessions.id, messages.sessionId))
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.role, "teacher"),
          eq(sessions.userId, sessionUserId(tokenHash)),
          isNotNull(sessions.persona),
        ),
      )
      .limit(1),
  ]);
  const row = lineRows[0];
  return {
    user: userRows[0]?.user ?? null,
    line: row?.persona ? { text: row.content, persona: row.persona } : null,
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
//
// Nothing waits on the database that doesn't need to: the learner's message
// is saved while the persona starts answering, the reply while the panels
// start being written, and the turn's closing writes go in one round-trip.
// ---------------------------------------------------------------------------

export interface TurnArgs {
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
 * The learner said something (`args.message`, in the conversation `inputs`
 * were loaded for): persist it, stream the persona's reply and persist that,
 * then write the correction and the suggestions around it and add them to the
 * reply.
 *
 * Returns the streamed `Response` (NDJSON).
 */
export function streamTurn(inputs: TurnInputs, args: TurnArgs): Response {
  const { sessionId, user, persona, profile, memories, history, gap, firstReply } = inputs;
  const text = args.message.trim();
  // The level in the learner's settings, read fresh every turn: it's the one
  // they chose, and changing it takes effect on their very next message.
  const level: CEFRLevel = user.englishLevel;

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
      const send = (event: unknown) => controller.enqueue(ndjsonLine(event));
      // Called off when the turn fails: a model call whose answer can no
      // longer be saved is only paid for.
      const abort = new AbortController();
      try {
        // 1. The persona's reply, streamed. This is the only wait the learner
        //    really feels — so it starts right away, while their message is
        //    saved (it is never lost: a reply only follows once it is). The
        //    model doesn't need the message saved, and its first word takes
        //    far longer to come than the insert does.
        const savingMessage = db
          .insert(messages)
          .values({ sessionId, role: "user", content: text })
          .returning()
          .then(([row]) => row);
        let conversation = "";
        let announced = false;
        const replying = streamTeacherChat(
          { persona, history, context },
          (delta) => {
            conversation += delta;
            if (announced) send({ type: "partial", partial: { conversation } });
          },
          { abortSignal: abort.signal },
        );
        // Awaited below, after the message: if it fails first, this must not
        // go unhandled in the meantime.
        replying.catch(() => {});

        send({ type: "userMessage", userMessage: toClientMessage(await savingMessage) });
        announced = true;
        if (conversation) send({ type: "partial", partial: { conversation } });
        await replying;
        conversation = conversation.trim();
        if (!conversation) throw new Error("The model returned an empty reply.");

        // 2. The correction and the suggestions — the suggestions are ways to
        //    answer the reply, so they're written from its text, as soon as
        //    it's complete. They don't need it saved: they start while it is.
        const writingPanels = generateTeacherPanels(
          {
            profile,
            memories,
            history: history.slice(-PANELS_HISTORY_LIMIT),
            context: { ...context, personaReply: conversation, brief: persona.brief },
          },
          { abortSignal: abort.signal },
        ).catch((error: unknown) => {
          // Non-fatal by design. The learner has already read the reply on
          // screen; losing the correction for one turn is a far smaller failure
          // than throwing away a message they just read.
          if (!abort.signal.aborted) console.error("[chat stream] panels failed, degrading", error);
          return null;
        });

        // Saved as soon as it's complete, before its panels: the client needs
        // its id to ask for its voice (/api/speech), which then plays while the
        // panels are written. If the panels never come, the reply the learner
        // has already read and heard still stands.
        const replyRow = await db
          .insert(messages)
          .values({ sessionId, role: "teacher", content: conversation })
          .returning()
          .then(([row]) => row);
        send({ type: "reviewing", teacherMessage: toClientMessage(replyRow) });

        const panels = await writingPanels;
        const turn: PersonaTurn = {
          conversation,
          level,
          learnerMessage: text,
          ...(args.spoken ? { learnerSpoke: true } : {}),
          feedback: panels?.feedback ?? null,
          suggestions: panels?.suggestions ?? null,
          memoryUpdates: panels?.memoryUpdates ?? [],
        };

        // The panels on the reply, the conversation to the top of the
        // learner's list and what was learned about them: one round-trip.
        await db.batch([
          db.update(messages).set({ payload: turn }).where(eq(messages.id, replyRow.id)),
          db.update(sessions).set({ updatedAt: new Date() }).where(eq(sessions.id, sessionId)),
          ...memoryUpserts(user.id, turn.memoryUpdates),
        ]);

        send({
          type: "done",
          turn,
          teacherMessage: toClientMessage({ ...replyRow, payload: turn }),
          level,
        });
        controller.close();
      } catch (error) {
        abort.abort();
        console.error("[chat stream]", error);
        try {
          send({ type: "error", error: "Could not get a reply. Please try again." });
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
