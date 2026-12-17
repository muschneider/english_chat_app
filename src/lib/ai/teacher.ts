import {
  NoObjectGeneratedError,
  generateObject,
  streamText,
  type LanguageModelUsage,
  type ModelMessage,
  type ProviderMetadata,
} from "ai";
import type { z } from "zod";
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
import { chooseQuestionMove } from "./rhythm";
import { panelsSchema, type Panels } from "./schema";
import {
  briefPersonaDetailsSchema,
  personaDetailsSchema,
  type BriefPersonaDetails,
  type Persona,
  type PersonaDetails,
} from "./persona";
import {
  buildBriefPersonaSystem,
  buildChatSystem,
  buildPanelsInput,
  buildPanelsSystem,
  buildPersonaSystem,
  buildThisReplyNote,
  type BriefPersonaRequest,
  type LearnerProfile,
  type PersonaRequest,
  type SystemPrompt,
  type TurnContext,
} from "./prompt";

/**
 * Every model call of a conversation lives here:
 *
 *   - `generatePersonaDetails` — once, when the conversation starts.
 *     (`generateBriefPersonaDetails` instead, when it starts from one of the
 *     learner's contexts.)
 *   - `streamTeacherChat`      — every turn: the persona's reply, streamed.
 *   - `generateTeacherPanels`  — every turn, after it: correction + suggestions.
 *
 * ("Teacher" is a historical name. The persona is deliberately NOT a teacher;
 * the teaching happens in the panels, around the conversation.)
 */

export interface ChatArgs {
  /** Who is speaking — the whole character sheet, every turn. */
  persona: Persona;
  /** The transcript so far, ending with the learner's new message. */
  history: ModelMessage[];
  context: TurnContext;
}

export interface PanelsArgs {
  /** Who the learner is. Only the panels know; the persona has just met them. */
  profile: LearnerProfile;
  /** Durable facts about the learner, so suggestions are things they'd say. */
  memories: UserMemoryRow[];
  /** The recent transcript, ending with the learner's new message — as the chat gets it. */
  history: ModelMessage[];
  context: TurnContext;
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
  // conversation + full A1 toolkit + feedback + a periodic assessment. At
  // 1800 the JSON was getting truncated (finishReason 'length' → unparseable
  // object). And the cap covers the model's thinking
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
 * Costs one extra round-trip, and only on the rare call that failed. That is
 * always the better trade here: on the panels the alternative is a turn with no
 * correction, and on a persona it's one written from the roll alone.
 */
async function generateStructured<SCHEMA extends z.ZodType>(call: {
  task: ModelTask;
  route: ModelRoute;
  schema: SCHEMA;
  system: SystemPrompt;
  messages: ModelMessage[];
  abortSignal?: AbortSignal;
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
        abortSignal: call.abortSignal,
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
 * Write the story of a new persona around its roll (see persona.ts). One
 * structured call; it throws if even the retry fails, and the caller falls
 * back to a persona built from the roll alone.
 */
export async function generatePersonaDetails(
  request: PersonaRequest,
  options: ModelCallOptions = {},
): Promise<PersonaDetails> {
  return generateStructured({
    task: "persona",
    route: options.route ?? MODEL_ROUTES.persona,
    schema: personaDetailsSchema,
    system: buildPersonaSystem(request),
    messages: [{ role: "user", content: "Create this person and the scene now." }],
  });
}

/**
 * Write a new persona from the learner's brief, with its roll as suggestions
 * for what the brief leaves open (see persona.ts). Like
 * `generatePersonaDetails`, it throws if even the retry fails, and the caller
 * falls back to the roll alone.
 */
export async function generateBriefPersonaDetails(
  request: BriefPersonaRequest,
  options: ModelCallOptions = {},
): Promise<BriefPersonaDetails> {
  return generateStructured({
    task: "persona",
    route: options.route ?? MODEL_ROUTES.persona,
    schema: briefPersonaDetailsSchema,
    system: buildBriefPersonaSystem(request),
    messages: [{ role: "user", content: "Create this person and the scene now." }],
  });
}

// ---------------------------------------------------------------------------
// A reply is two calls, one after the other: the persona's line (streamed free
// text), then the panels around it (one structured object).
//
// One call used to produce both, as a single streamed JSON object. It made the
// app feel broken: the model has to commit to JSON structure from its very
// first token, so nothing reached the screen until the whole object was ready
// (measured at 39.5 s with a reasoning model, 2.9 s with a fast one).
//
// They run in sequence, not in parallel, on purpose: the suggestions are ways
// to answer the persona's reply, so they can't be written before it exists.
// ---------------------------------------------------------------------------

/**
 * Stream the persona's reply as free text — no JSON schema, no structured
 * commitment. `onTextDelta` is invoked on every chunk the model emits, so the
 * chat bubble grows immediately. Resolves to the full text once finished.
 */
export async function streamTeacherChat(
  args: ChatArgs,
  onTextDelta: (delta: string) => void,
  options: ModelCallOptions = {},
): Promise<string> {
  const { persona, history, context } = args;
  const route = options.route ?? MODEL_ROUTES.chat;
  const system = buildChatSystem(persona, context);
  // Whether this reply asks anything is decided here, not left to the model,
  // which would ask every time (rhythm.ts).
  const question = context.question ?? chooseQuestionMove(history);

  // The learner always speaks first, so there is always a message to answer.
  // The AI SDK requires at least one, and a seed that reads like a stage
  // direction keeps the model in the scene if one is ever missing.
  const messages: ModelMessage[] = [
    ...(history.length > 0
      ? history
      : [{ role: "user" as const, content: "[They look at you and smile, but don't say anything yet.]" }]),
    { role: "system", content: buildThisReplyNote(question, context.level, !!persona.brief) },
  ];

  const startedAt = Date.now();
  let firstTextAt: number | undefined;
  const result = streamText({
    // The route keeps the thinking budget small: this is the one call the
    // learner watches. See MODEL_ROUTES for the measurements.
    ...routeCall(route),
    instructions: cachedInstructions(system.stable, system.volatile),
    messages,
    // For the THIS REPLY note at the end of `messages`.
    allowSystemInMessages: true,
    // A reply is short by design (1–5 sentences). Plenty of headroom, thinking
    // included; the model stops as soon as the line is naturally done.
    maxOutputTokens: 2048,
    maxRetries: 2,
    abortSignal: options.abortSignal,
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
 * Generate the panels around a reply — the correction of the learner's message,
 * the three suggestions, and memory — as one JSON object. Expects
 * `context.learnerMessage` and `context.personaReply`: the two halves of the
 * exchange it is about.
 */
export async function generateTeacherPanels(
  args: PanelsArgs,
  options: ModelCallOptions = {},
): Promise<Panels> {
  const { history, context, profile, memories } = args;

  return generateStructured({
    task: "panels",
    route: options.route ?? MODEL_ROUTES.panels,
    schema: panelsSchema,
    system: buildPanelsSystem(profile, memories, context),
    // The conversation as one transcript, not as chat turns: as turns, the
    // model answers the learner's message itself (see `buildPanelsInput`).
    messages: [{ role: "user", content: buildPanelsInput(history, context) }],
    abortSignal: options.abortSignal,
  });
}