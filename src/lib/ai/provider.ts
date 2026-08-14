import type { LanguageModel } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * The model behind the tutor.
 *
 * Chosen by measurement, not by reputation. The tutor's hot path is "learner
 * sends a message → Sam's first characters hit the screen", so the metric that
 * matters is time-to-first-token. Right behind it sits the panels call, which
 * has to emit valid JSON matching `panelsSchema` — and which the learner also
 * waits on, because the input box stays disabled until the turn is persisted.
 *
 * Measured on OpenRouter with this app's real prompts (B1 learner, 8-message
 * history, ~7k input tokens, assessment + pattern both due):
 *
 *   model                        1st char   panels     panels JSON
 *   deepseek-v4-flash             1.1 s     11.6 s     ok, but one call hung
 *                                                      for 223 s
 *   gemma-4-31b-it                0.6 s     13–26 s    ok
 *   hy3-preview (reasoning off)   3.7–5.0 s 12.4 s     ok
 *   mimo-v2.5                     no stream 10.0 s     ok
 *   solar-pro4                    0.8–2.3 s 16.0 s     FAILS 2 in 6
 *   gemini-2.5-flash-lite         0.5 s      2.5 s     parses, but reports
 *                                                      zero corrections and
 *                                                      mirrors the learner's
 *                                                      broken grammar back
 *   qwen3.7-flash / glm-4.7-flash   —          —       empty chat reply
 *   gpt-5.6-luna                  0.9–1.2 s  8.1 s     12 for 12
 *
 * `gpt-5.6-luna` wins on both axes and is also the cheapest model on OpenRouter
 * in its intelligence tier (~$0.90 per blended MTok; nothing scoring above it
 * costs less). The genuinely cheaper models each break something this app
 * depends on: `solar-pro4` is 4x cheaper but loses one panel in three,
 * `hy3-preview` is half the price but 4x slower to the first character, and
 * `gemini-2.5-flash-lite` is fast and cheap while silently producing no
 * feedback at all — which is the entire point of the app.
 *
 * Roughly $0.0011 per turn at ~7k input / ~1k output tokens.
 */
export const TEACHER_MODEL_ID = "openai/gpt-5.6-luna";

/**
 * Reasoning budget for the CHAT half of a reply.
 *
 * The model thinks before it writes, and every thinking token is a token the
 * learner spends staring at a typing indicator. Measured on the same prompts:
 * `low` reaches the first character in 0.9–1.2 s, the default `medium` in
 * 1.2–1.8 s, and — counter-intuitively — `none` in 4.7–7.2 s. Sam's line is
 * two sentences of small talk; it does not need a reasoning budget, and the
 * replies at `low` were indistinguishable from `medium`.
 *
 * Deliberately NOT applied to the panels call: that one writes a nested JSON
 * object under a 4k-token cap, it is the call that breaks when a model is
 * rushed, and it measured 12 for 12 at the default budget.
 */
export const CHAT_PROVIDER_OPTIONS = {
  openrouter: { reasoning: { effort: "low" } },
} as const;

let cached: LanguageModel | null = null;

/**
 * Lazily build the OpenRouter model. OpenRouter speaks the OpenAI chat
 * completions protocol at https://openrouter.ai/api/v1 and authenticates with
 * a standard `Authorization: Bearer` header, which the AI SDK sets from
 * `apiKey`.
 *
 * Kept lazy so importing this module during `next build` never throws.
 */
export function getTeacherModel(): LanguageModel {
  if (cached) return cached;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Copy .env.example to .env.local and add your OpenRouter key (https://openrouter.ai/keys).",
    );
  }

  // NOTE: `supportsStructuredOutputs` is deliberately left off, which makes the
  // AI SDK log "the feature responseFormat is not supported" on every
  // `generateObject` call. That warning is expected, not a misconfiguration —
  // the schema is handed to the model in the prompt instead (see
  // `outputFormatBlock` / `buildPanelsSystem`). Turning native structured
  // outputs on was measured and it makes things WORSE: the panels call failed
  // 3 times out of 3 on this model, and the models that did answer under it
  // returned empty panels — zero corrections, no assessment, no pattern.
  const openrouter = createOpenAICompatible({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    // Optional OpenRouter attribution headers — they identify the app on the
    // dashboard and cost nothing.
    headers: {
      "HTTP-Referer": process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
      "X-Title": "English Conversation Tutor",
    },
  });

  cached = openrouter(TEACHER_MODEL_ID);
  return cached;
}
