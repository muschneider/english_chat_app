import type { LanguageModel, SystemModelMessage } from "ai";
import {
  createOpenAICompatible,
  type MetadataExtractor,
} from "@ai-sdk/openai-compatible";

/**
 * Every distinct job this app hands to a language model.
 *
 * They are routed separately because they want different things from a model:
 *
 * - `chat`      — the persona's streamed reply. The one call the learner
 *                 watches, so time-to-first-character rules, then voice.
 * - `panels`    — what goes around a reply: the correction of the learner's
 *                 message, the three suggestions, memory. Accuracy and valid
 *                 JSON — and speed again, since the input box stays disabled
 *                 until it ends.
 * - `persona`   — once per conversation: the character sheet and the scene,
 *                 written around the facts rolled in persona.ts. The learner
 *                 waits for it after pressing "Nova".
 * - `translate` — the on-demand translate button. Short and trivial.
 */
export type ModelTask = "chat" | "panels" | "persona" | "translate";

/** OpenRouter's unified `reasoning.effort`. Not every model takes every value. */
export type ReasoningEffort = "none" | "minimal" | "low" | "medium" | "high";

export interface ModelRoute {
  /** OpenRouter model id. */
  model: string;
  /** How long the model thinks before it writes. */
  reasoning: ReasoningEffort;
  /**
   * Models OpenRouter tries, in order, when `model` itself errors out (outage,
   * rate limit). An unparseable structured call is also re-run on the first of
   * these (`generateStructured` in teacher.ts), since the same prompt on a
   * different model almost never breaks the same way twice.
   *
   * Every fallback must accept `reasoning` as written — the setting travels
   * with the request.
   */
  fallbacks: readonly string[];
}

export interface ModelCallOptions {
  /**
   * Run on this route instead of the task's entry in `MODEL_ROUTES`. Only the
   * model benchmark (`scripts/bench-models.ts`) sets it.
   */
  route?: ModelRoute;
}

/**
 * Which model does which job.
 *
 * Pinned in code, not env, next to the measurements that justify each choice.
 * Measured with `npm run bench:models` (scripts/bench-models.ts) in December
 * 2026: the app's own prompts and functions, five Brazilian learners from A1
 * to B2 (one whose message is already correct, one with an assessment and a
 * pattern drill due), two runs each, every output judged blind against the
 * previous production model by a third lab's model (google/gemini-4-hydrogen).
 *
 * Those runs predate random personas: they measured the prompts of the old
 * fixed tutor, and its panels (toolkit, answer structures, assessment). The
 * calls kept their shape — streamed plain text, one JSON object — so the
 * choices below still stand, but the numbers are worth re-measuring.
 *
 *   chat               first char p50/p90   judge (win/loss/tie)
 *   gpt-5.6-luna low   1.3 s / 2.1 s        (previous)
 *   gpt-6-luna none    0.7–1.0 s / 0.8–1.6  13/13/4 over 30 pairs   ← chosen
 *   gpt-6-luna low     2.2 s / 4.4 s        5/2/3, but twice the wait
 *   claude-haiku-5.5   0.8 s / 1.2–2.2 s    0/9/1 — two questions per
 *                                           message, "X or Y?" endings
 *   gpt-6.1-terra none 2.8 s / 3.4 s        2/8/0 — smarter is not chattier
 *
 *   panels             p50/p90        errors caught  judge
 *   gpt-5.6-luna med   8.5 / 11.1 s   92%            (previous)
 *   gpt-6-luna low     4.8 / 7.5 s    100%           6/2/2 and 7/2/1   ← chosen
 *   gpt-6-luna medium  10.9 / 16.2 s  100%           7/0/3, beats low 8/2 — but
 *                                     the input box stays disabled until this
 *                                     call ends, so it costs the learner ~5 s
 *                                     on every turn
 *   claude-haiku-5.5   10.5 / 14.6 s  100%           5/3/2; skipped a due
 *                                     assessment, and costs MORE than before:
 *                                     its tokenizer counts this app's prompts
 *                                     at ~1.5x the tokens
 *   meta/muse-ember    4.5 / 7.2 s    92%            6/4/0
 *   gpt-6.1-terra med  17–20 s on the assessment turns, at 10x the cost, for
 *                      a tie with gpt-6-luna
 *
 *   persona            not measured yet. gpt-6-luna, which wrote 14/14 valid
 *                      JSON objects on the old opening turn, at `low`: a
 *                      character sheet needs invention more than deliberation,
 *                      and the learner is waiting on it
 *   translate          gpt-6-luna none: 0.7 s instead of 3.4 s
 *
 * A reply turn (chat + panels) costs ~$0.0005 with the shared instructions
 * served from cache (~$0.0014 when the cache is cold), against ~$0.003 before.
 * Every call logs what it actually cost — grep the server logs for `[llm]`.
 */
export const MODEL_ROUTES = {
  chat: {
    model: "openai/gpt-6-luna",
    reasoning: "none",
    fallbacks: ["anthropic/claude-haiku-5.5"],
  },
  panels: {
    model: "openai/gpt-6-luna",
    reasoning: "low",
    fallbacks: ["openai/gpt-5.6-luna"],
  },
  persona: {
    model: "openai/gpt-6-luna",
    reasoning: "low",
    fallbacks: ["openai/gpt-5.6-luna"],
  },
  translate: {
    model: "openai/gpt-6-luna",
    reasoning: "none",
    fallbacks: ["anthropic/claude-haiku-5.5"],
  },
} as const satisfies Record<ModelTask, ModelRoute>;

/** What OpenRouter reports about a call beyond the standard usage numbers. */
export interface OpenRouterCallInfo {
  /** The provider that actually served the call (e.g. "OpenAI", "Anthropic"). */
  provider?: string;
  /** The model that actually served the call — differs from the route on a fallback. */
  model?: string;
  /** What the call cost, in USD. */
  cost?: number;
  /** Prompt tokens written to the provider's cache by this call. */
  cacheWriteTokens?: number;
}

function readCallInfo(body: unknown, into: OpenRouterCallInfo): void {
  if (!body || typeof body !== "object") return;
  const b = body as {
    provider?: unknown;
    model?: unknown;
    usage?: { cost?: unknown; prompt_tokens_details?: { cache_write_tokens?: unknown } };
  };
  if (typeof b.provider === "string") into.provider = b.provider;
  if (typeof b.model === "string") into.model = b.model;
  if (typeof b.usage?.cost === "number") into.cost = b.usage.cost;
  const writes = b.usage?.prompt_tokens_details?.cache_write_tokens;
  if (typeof writes === "number") into.cacheWriteTokens = writes;
}

function toMetadata(info: OpenRouterCallInfo) {
  return {
    openrouter: Object.fromEntries(
      Object.entries(info).filter(([, value]) => value !== undefined),
    ) as Record<string, string | number>,
  };
}

/**
 * Lifts the OpenRouter-only fields out of the raw response into
 * `providerMetadata.openrouter`. The provider's own usage schema drops
 * `cache_write_tokens`, and the served-by provider isn't part of it at all.
 */
const openRouterMetadata: MetadataExtractor = {
  async extractMetadata({ parsedBody }) {
    const info: OpenRouterCallInfo = {};
    readCallInfo(parsedBody, info);
    return toMetadata(info);
  },
  createStreamExtractor() {
    const info: OpenRouterCallInfo = {};
    return {
      processChunk: (chunk) => readCallInfo(chunk, info),
      buildMetadata: () => toMetadata(info),
    };
  },
};

/**
 * Accepts the `cache_control` marker at message level (where the AI SDK puts a
 * system message's provider options) and moves it onto the text block, which
 * is the only place OpenRouter reads it. Measured on the chat prompt: the
 * second identical call read 4,119 cached tokens and cost 7.7x less on
 * `claude-haiku-5.5`, 7x less on `gpt-6-luna`. OpenAI models also cache
 * without the marker; there it becomes an explicit breakpoint.
 */
function moveCacheControlOntoText(body: Record<string, unknown>): Record<string, unknown> {
  if (!Array.isArray(body.messages)) return body;
  return {
    ...body,
    messages: body.messages.map((message: Record<string, unknown>) => {
      const { cache_control: cacheControl, ...rest } = message;
      if (!cacheControl || typeof rest.content !== "string") return message;
      return {
        ...rest,
        content: [{ type: "text", text: rest.content, cache_control: cacheControl }],
      };
    }),
  };
}

const models = new Map<string, LanguageModel>();
let openrouter: ReturnType<typeof createOpenAICompatible> | null = null;

/**
 * OpenRouter speaks the OpenAI chat completions protocol at
 * https://openrouter.ai/api/v1 and authenticates with a standard
 * `Authorization: Bearer` header, which the AI SDK sets from `apiKey`.
 *
 * Kept lazy so importing this module during `next build` never throws.
 */
function languageModel(modelId: string): LanguageModel {
  const existing = models.get(modelId);
  if (existing) return existing;

  if (!openrouter) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is not set. Copy .env.example to .env.local and add your OpenRouter key (https://openrouter.ai/keys).",
      );
    }

    // NOTE: `supportsStructuredOutputs` is deliberately left off, which makes
    // the AI SDK log "the feature responseFormat is not supported" on every
    // `generateObject` call. That warning is expected, not a misconfiguration —
    // the schema is handed to the model in the prompt instead (see
    // `outputFormatBlock` / `buildPanelsSystem`). Turning native structured
    // outputs on was measured on gpt-5.6-luna and it made things WORSE: the
    // panels call failed 3 times out of 3, and the models that did answer
    // under it returned empty panels — zero corrections, no assessment, no
    // pattern.
    openrouter = createOpenAICompatible({
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey,
      // Optional OpenRouter attribution headers — they identify the app on the
      // dashboard and cost nothing.
      headers: {
        "HTTP-Referer": process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
        "X-Title": "English Conversation Tutor",
      },
      includeUsage: true,
      metadataExtractor: openRouterMetadata,
      transformRequestBody: moveCacheControlOntoText,
    });
  }

  const model = openrouter(modelId);
  models.set(modelId, model);
  return model;
}

/**
 * The model plus the OpenRouter request fields for one call on `route`.
 *
 * Deliberately no `session_id`, even though OpenRouter suggests one for
 * multi-turn chats. Measured: with it, OpenAI's prompt cache is split per
 * conversation, so every new conversation re-wrote the whole prompt (at 1.25x)
 * instead of reading the instructions every learner shares — chat calls cost
 * $0.00038 instead of $0.00005-0.00008, panels $0.0008-0.0010 instead of
 * $0.0004-0.0005. Without it, the shared instructions are read from cache
 * across all learners, and a conversation still reads its own earlier turns.
 */
export function routeCall(route: ModelRoute) {
  return {
    model: languageModel(route.model),
    providerOptions: {
      openrouter: {
        reasoning: { effort: route.reasoning },
        ...(route.fallbacks.length > 0 ? { models: [...route.fallbacks] } : {}),
      },
    },
  };
}

/** `route` moved on to its first fallback model, or null when it has none. */
export function fallbackRoute(route: ModelRoute): ModelRoute | null {
  const [next, ...rest] = route.fallbacks;
  return next ? { model: next, reasoning: route.reasoning, fallbacks: rest } : null;
}

/**
 * A system prompt split into the part that repeats across calls and the part
 * that doesn't.
 *
 * `stable` is marked as a cache breakpoint: Anthropic models only cache what
 * is marked, OpenAI models cache any repeated prefix of 1,024+ tokens on their
 * own. Either way the cache only pays off if `stable` is byte-for-byte the
 * same from call to call — anything that varies per learner or per turn
 * belongs in `volatile`.
 */
export function cachedInstructions(
  stable: string,
  volatile?: string,
): SystemModelMessage[] {
  const instructions: SystemModelMessage[] = [
    {
      role: "system",
      content: stable,
      providerOptions: { openaiCompatible: { cache_control: { type: "ephemeral" } } },
    },
  ];
  if (volatile) instructions.push({ role: "system", content: volatile });
  return instructions;
}
