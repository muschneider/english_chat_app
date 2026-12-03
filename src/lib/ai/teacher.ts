import {
  NoObjectGeneratedError,
  generateObject,
  streamText,
  type LanguageModelUsage,
  type ModelMessage,
  type ProviderMetadata,
} from "ai";
import { z } from "zod";
import type { UserMemoryRow } from "@/lib/db/schema";
import {
  MODEL_ROUTES,
  cachedInstructions,
  fallbackRoute,
  routeCall,
  type ModelCallOptions,
  type ModelRoute,
  type ModelTask,
} from "./provider";
import { reportModelCall } from "./usage";
import {
  panelsSchema,
  teacherTurnSchema,
  type Panels,
  type TeacherTurn,
} from "./schema";
import {
  TEACHER_SYSTEM_PROMPT,
  buildChatSystem,
  buildContextBlock,
  buildPanelsSystem,
  buildProfileBlock,
  type LearnerProfile,
  type SystemPrompt,
  type TurnContext,
} from "./prompt";

const outputFormatBlock = [
  "=== OUTPUT FORMAT ===",
  "Always respond with a single json object (no markdown fences, no prose around it) " +
    "matching this JSON Schema:",
  JSON.stringify(z.toJSONSchema(teacherTurnSchema)),
].join("\n");

export interface GenerateTurnArgs {
  history: ModelMessage[];
  context: TurnContext;
  /** Who the learner is — always known, so the tutor never loses their identity. */
  profile: LearnerProfile;
  /** Durable, cross-session facts the tutor already knows about the learner. */
  memories: UserMemoryRow[];
}

/**
 * The fixed part of a `start` / `hint` turn: the full tutor prompt plus the
 * JSON Schema — the word "json" and the schema are both required by the JSON
 * response format. Identical for every learner, so it is served from the
 * prompt cache (see `SystemPrompt`).
 */
const TURN_INSTRUCTIONS = [TEACHER_SYSTEM_PROMPT, outputFormatBlock].join("\n\n");

/** Build the system prompt + message list passed to the model for a turn. */
function buildTurnInput({
  history,
  context,
  profile,
  memories,
}: GenerateTurnArgs) {
  const system: SystemPrompt = {
    stable: TURN_INSTRUCTIONS,
    volatile: [
      buildProfileBlock(profile, memories),
      buildContextBlock(context),
      "Now write the json object for this turn, exactly as OUTPUT FORMAT above describes — nothing else.",
    ].join("\n\n"),
  };

  // The AI SDK requires at least one message. On the very first turn there is
  // no learner message yet, so we seed a kickoff instruction. It is phrased as
  // a stage direction rather than a fake learner line ("let's begin our
  // lesson") — a seed that sounds like a student asking for class pulls the
  // model straight back into teacher mode, which is exactly what this app is
  // trying to avoid.
  const messages: ModelMessage[] =
    history.length > 0
      ? history
      : [
          {
            role: "user",
            content:
              "[The chat window just opened. Nothing has been said yet. Send the first message.]",
          },
        ];

  return { system, messages };
}

/** One open `{` or `[`, and what has been written inside it since the last comma. */
interface Frame {
  open: "{" | "[";
  /** Offset in the output of the last comma at this depth, or -1 if none yet. */
  commaAt: number;
  /** Has a `:` been written at this depth since that comma? (objects) */
  sawColon: boolean;
  /** Has anything at all been written since that comma? (arrays) */
  sawValue: boolean;
}

/**
 * Last-resort repair for a structured response the JSON parser rejected.
 *
 * Models damage structured output in a small number of very repeatable ways,
 * and every one of them otherwise costs the learner an entire turn. All the
 * ones seen in production here are the same mistake — the model begins another
 * member, thinks better of it, and closes the container anyway:
 *
 *     …"grammarTip":"Use I usually + verb.","}          ← a bare quote
 *     …"encouragement":"Hi is natural.",""}             ← an empty string
 *
 * plus plain truncation, where the response simply ends a `}` short.
 *
 * So rather than pattern-matching each variant, this enforces the underlying
 * rule: **after a comma, an object owes you `"key": value` and an array owes
 * you a value. If the container closes before that arrives, everything from
 * the comma onward is junk.** Truncation is then just the same rule applied at
 * end-of-input, with the missing brackets appended.
 *
 * It only ever DELETES trailing punctuation and APPENDS closing brackets —
 * never rewrites a value — so it cannot turn a wrong answer into a plausible
 * one. The worst case is that it deletes a member the model half-wrote, which
 * is exactly what the schema defaults are there to absorb.
 *
 * The result is re-parsed before being handed back: if the repair didn't
 * actually produce valid JSON we return null and `generateObject` throws
 * exactly as it would have.
 *
 * Exported for testing.
 */
export function repairModelJson({ text }: { text: string }): Promise<string | null> {
  const original = text.trim();

  // ```json … ``` fences.
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(original);
  const src = fenced ? fenced[1].trim() : original;

  const stack: Frame[] = [];
  let out = "";
  let inString = false;
  let escaped = false;

  /** Mark that the innermost container now holds a value for its current member. */
  const noteValue = () => {
    const top = stack[stack.length - 1];
    if (top) top.sawValue = true;
  };

  /**
   * Cut `text` back to the last comma when the member it promised never
   * materialised. An object owes a `:`; an array just owes a value.
   */
  const dropIncompleteMember = (text: string, frame: Frame): string => {
    const complete = frame.open === "{" ? frame.sawColon : frame.sawValue;
    return frame.commaAt >= 0 && !complete ? text.slice(0, frame.commaAt) : text;
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];

    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === '"') {
      // A quote opening a key the model never finished, with the container
      // closing right after it (`,"}`). Left alone it would swallow the brace
      // into a string and corrupt everything downstream, so catch it here —
      // the general rule below can only see structure it can still parse.
      const rest = src.slice(i + 1).trimStart();
      if (
        (rest.startsWith("}") || rest.startsWith("]")) &&
        out.trimEnd().endsWith(",")
      ) {
        continue;
      }
      inString = true;
      noteValue();
      out += ch;
      continue;
    }

    if (ch === "{" || ch === "[") {
      noteValue();
      stack.push({ open: ch, commaAt: -1, sawColon: false, sawValue: false });
      out += ch;
      continue;
    }

    if (ch === "}" || ch === "]") {
      const frame = stack.pop();
      if (frame) out = dropIncompleteMember(out, frame);
      out += ch;
      noteValue();
      continue;
    }

    const top = stack[stack.length - 1];
    if (top) {
      if (ch === ",") {
        top.commaAt = out.length;
        top.sawColon = false;
        top.sawValue = false;
      } else if (ch === ":") {
        top.sawColon = true;
      } else if (!/\s/.test(ch)) {
        top.sawValue = true;
      }
    }
    out += ch;
  }

  // Whatever is still open was cut off mid-write: terminate the string, then
  // work outwards discarding each unfinished member and closing its container.
  let s = inString ? `${out}"` : out;
  while (stack.length > 0) {
    const frame = stack.pop()!;
    s = dropIncompleteMember(s, frame).replace(/,\s*$/, "");
    s += frame.open === "{" ? "}" : "]";
  }

  if (s === original) return Promise.resolve(null);
  try {
    JSON.parse(s);
  } catch {
    return Promise.resolve(null);
  }
  // Worth surfacing: a model that needs repairing often is a model about to
  // start failing outright, and it is completely invisible otherwise.
  console.warn("[teacher] repaired a malformed structured response");
  return Promise.resolve(s);
}

const CALL_OPTIONS = {
  // The structured turn can be large: on a single turn the model may emit
  // conversation + full A1 toolkit + feedback + a periodic assessment + a
  // detectedPattern. At 1800 the JSON was getting truncated (finishReason
  // 'length' → unparseable object). And the cap covers the model's thinking
  // too, not just the JSON — 4096 was enough at `medium` on gpt-5.6-luna, but
  // a model that thinks longer would run out mid-object. Give it comfortable
  // headroom; the model still stops as soon as the object is complete, so
  // normal turns stay cheap and are actually FASTER (they finish instead of
  // running to the cap).
  maxOutputTokens: 8192,
  // NOTE: `maxRetries` only covers retryable transport/API errors. A response
  // that arrives intact but doesn't parse is NOT retried by the SDK — that's
  // what `experimental_repairText` and the retry in `generateStructured` are
  // for.
  maxRetries: 2,
  experimental_repairText: repairModelJson,
} as const;

/**
 * One structured call on `route`, reported to the usage log, run again once if
 * the model's output couldn't be turned into an object.
 *
 * `repairModelJson` fixes the malformations we've actually seen, but the set of
 * ways a model can mangle JSON is open-ended — we found a second variant hours
 * after shipping the first fix. Sampling is the cheap, general answer: the same
 * prompt run twice almost never breaks the same way twice — and run on a
 * different model (the route's first fallback, when it has one) even less so.
 *
 * Costs one extra round-trip, and only on the rare turn that failed. That is
 * always the better trade here: on `start` and `hint` the alternative is an
 * error in the learner's face, and on the panels it's a turn with no feedback.
 */
async function generateStructured<SCHEMA extends z.ZodType>(call: {
  task: ModelTask;
  route: ModelRoute;
  schema: SCHEMA;
  system: SystemPrompt;
  messages: ModelMessage[];
}): Promise<z.output<SCHEMA>> {
  const attempt = async (route: ModelRoute): Promise<z.output<SCHEMA>> => {
    const startedAt = Date.now();
    let usage: LanguageModelUsage | undefined;
    let providerMetadata: ProviderMetadata | undefined;
    try {
      const result = await generateObject({
        ...routeCall(route),
        schema: call.schema,
        instructions: cachedInstructions(call.system.stable, call.system.volatile),
        messages: call.messages,
        ...CALL_OPTIONS,
      });
      ({ usage, providerMetadata } = result);
      reportModelCall({ task: call.task, route, startedAt, usage, providerMetadata });
      return result.object as z.output<SCHEMA>;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) usage = error.usage;
      reportModelCall({ task: call.task, route, startedAt, usage, error });
      throw error;
    }
  };

  try {
    return await attempt(call.route);
  } catch (error) {
    if (!NoObjectGeneratedError.isInstance(error)) throw error;
    const retry = fallbackRoute(call.route) ?? call.route;
    console.warn(
      `[teacher] ${call.task}: unparseable object, retrying once on ${retry.model}`,
    );
    return attempt(retry);
  }
}

/**
 * Calls the teacher model and returns the structured teacher turn. The
 * learner's identity + long-term memory and the dynamic tutor state are merged
 * into the system prompt so they never leak into the visible conversation text.
 */
export async function generateTeacherTurn(
  args: GenerateTurnArgs,
  options: ModelCallOptions = {},
): Promise<TeacherTurn> {
  const { system, messages } = buildTurnInput(args);

  return generateStructured({
    task: "turn",
    route: options.route ?? MODEL_ROUTES.turn,
    schema: teacherTurnSchema,
    system,
    messages,
  });
}

// `streamTeacherTurn` used to live here: one `streamObject(teacherTurnSchema)`
// call that emitted the chat text and every panel together. It was removed
// because it made the tutor feel broken — the model has to commit to JSON
// structure from the very first token, so nothing reached the screen until the
// whole object was ready (measured at 39.5 s with a reasoning model, 2.9 s
// with a fast one). The reply path is now split; see below.

// ---------------------------------------------------------------------------
// Split reply: chat (streamed free text) + panels (one structured object),
// run in parallel by the service. See `buildChatSystem`/`buildPanelsSystem`
// for the rationale.
// ---------------------------------------------------------------------------

/**
 * Stream only the chat reply (the `conversation` text) as free text — no JSON
 * schema, no structured commitment. `onTextDelta` is invoked on every text
 * chunk the model emits, so the chat bubble grows immediately while the
 * side-panels call is still running. Resolves to the full text once finished.
 *
 * This is what makes a tutor "reply" feel instant with a reasoning model: the
 * model doesn't have to commit to JSON structure before writing Sam's line.
 */
export async function streamTeacherChat(
  args: GenerateTurnArgs,
  onTextDelta: (delta: string) => void,
  options: ModelCallOptions = {},
): Promise<string> {
  const { history, context, profile, memories } = args;
  const route = options.route ?? MODEL_ROUTES.chat;
  const system = buildChatSystem(profile, memories, context);

  // On the very first turn there is no learner message yet; seed a kickoff
  // instruction (mirrors `buildTurnInput` for the combined path).
  const messages: ModelMessage[] =
    history.length > 0
      ? history
      : [
          {
            role: "user",
            content:
              "[The chat window just opened. Nothing has been said yet. Send the first message.]",
          },
        ];

  const startedAt = Date.now();
  let firstTextAt: number | undefined;
  const result = streamText({
    // The route keeps the thinking budget small: this is the one call the
    // learner watches. See MODEL_ROUTES for the measurements.
    ...routeCall(route),
    instructions: cachedInstructions(system.stable, system.volatile),
    messages,
    // Chat text is short by design (1–5 sentences). Plenty of headroom, thinking
    // included; the model stops as soon as Sam's line is naturally done.
    maxOutputTokens: 2048,
    maxRetries: 2,
  });

  let full = "";
  for await (const delta of result.textStream) {
    if (delta) {
      firstTextAt ??= Date.now();
      full += delta;
      onTextDelta(delta);
    }
  }

  let usage: LanguageModelUsage | undefined;
  let providerMetadata: ProviderMetadata | undefined;
  let error: unknown;
  try {
    [usage, providerMetadata] = await Promise.all([
      result.usage,
      result.providerMetadata,
    ]);
  } catch (caught) {
    error = caught;
  }
  reportModelCall({ task: "chat", route, startedAt, firstTextAt, usage, providerMetadata, error });
  return full;
}

/**
 * Generate only the structured side-panels (feedback / toolkit / assessment /
 * patterns / level vote / memory) as one JSON object. The chat text is
 * produced by a parallel `streamTeacherChat` call. Resolves to the validated
 * `Panels` object once the model finishes.
 */
export async function generateTeacherPanels(
  args: GenerateTurnArgs,
  options: ModelCallOptions = {},
): Promise<Panels> {
  const { history, context, profile, memories } = args;
  // A CEFR assessment and a pattern drill are the panel fields that judge the
  // most and come up the least (about one turn in six), so those turns get
  // their own route.
  const task: ModelTask =
    context.assessmentDue || context.patternToDrill ? "panelsDeep" : "panels";
  const system = buildPanelsSystem(profile, memories, context);

  // The panels call receives the SAME history (with the new user message
  // appended) as the chat call — every panel field judges the learner's
  // PAST messages, never the reply about to be written.
  const messages: ModelMessage[] =
    history.length > 0
      ? history
      : [
          {
            role: "user",
            content:
              "[The chat window just opened. Nothing has been said yet. There is no previous message to correct; feedback=null, assessment=null.]",
          },
        ];

  return generateStructured({
    task,
    route: options.route ?? MODEL_ROUTES[task],
    schema: panelsSchema,
    system,
    messages,
  });
}