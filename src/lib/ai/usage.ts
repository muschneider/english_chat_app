import type { LanguageModelUsage, ProviderMetadata } from "ai";
import type { ModelRoute, ModelTask, OpenRouterCallInfo } from "./provider";

/**
 * One finished model call, with what it cost and how long it took.
 *
 * Every call the app makes is reported here, so the model choice in
 * `MODEL_ROUTES` can be checked against production instead of against
 * estimates: real token counts (cached and reasoning ones included), the USD
 * cost OpenRouter charged, and the latency the learner actually waited.
 */
export interface ModelCallRecord {
  task: ModelTask;
  /** The model the route asked for. */
  model: string;
  reasoning: ModelRoute["reasoning"];
  /** Who served it: the provider, plus the model when a fallback answered. */
  servedBy?: string;
  /** Wall time of the whole call. */
  ms: number;
  /** Streaming calls only: time until the first visible character. */
  firstTextMs?: number;
  inputTokens?: number;
  cachedInputTokens?: number;
  cacheWriteTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  /** USD, as billed by OpenRouter. */
  cost?: number;
  /** Set when the call threw. */
  error?: string;
}

type Listener = (record: ModelCallRecord) => void;

function logLine(r: ModelCallRecord): void {
  const parts = [
    `task=${r.task}`,
    `model=${r.model}`,
    r.servedBy && `via=${r.servedBy}`,
    `reasoning=${r.reasoning}`,
    r.inputTokens !== undefined && `in=${r.inputTokens}`,
    r.cachedInputTokens && `cached=${r.cachedInputTokens}`,
    r.cacheWriteTokens && `cache_write=${r.cacheWriteTokens}`,
    r.outputTokens !== undefined && `out=${r.outputTokens}`,
    r.reasoningTokens && `thinking=${r.reasoningTokens}`,
    r.cost !== undefined && `cost=$${r.cost.toFixed(6)}`,
    r.firstTextMs !== undefined && `first_char=${r.firstTextMs}ms`,
    `total=${r.ms}ms`,
    r.error && `error=${JSON.stringify(r.error)}`,
  ].filter(Boolean);
  const line = `[llm] ${parts.join(" ")}`;
  if (r.error) console.warn(line);
  else console.info(line);
}

const listeners = new Set<Listener>([logLine]);

/**
 * Receive every model call record. Returns the unsubscribe function.
 *
 * `quiet` drops the default log line while the listener is attached — the
 * model benchmark collects records itself and would otherwise print each one.
 */
export function onModelCall(listener: Listener, opts: { quiet?: boolean } = {}): () => void {
  listeners.add(listener);
  if (opts.quiet) listeners.delete(logLine);
  return () => {
    listeners.delete(listener);
    if (opts.quiet) listeners.add(logLine);
  };
}

function describeError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 300);
  return String(error).slice(0, 300);
}

export function reportModelCall(call: {
  task: ModelTask;
  route: ModelRoute;
  startedAt: number;
  firstTextAt?: number;
  usage?: LanguageModelUsage;
  providerMetadata?: ProviderMetadata;
  error?: unknown;
}): void {
  const info = (call.providerMetadata?.openrouter ?? {}) as OpenRouterCallInfo;
  const rawCost = call.usage?.raw?.cost;
  const servedModel =
    info.model && !info.model.startsWith(call.route.model) ? ` ${info.model}` : "";

  const record: ModelCallRecord = {
    task: call.task,
    model: call.route.model,
    reasoning: call.route.reasoning,
    servedBy: info.provider ? `${info.provider}${servedModel}` : undefined,
    ms: Date.now() - call.startedAt,
    firstTextMs:
      call.firstTextAt !== undefined ? call.firstTextAt - call.startedAt : undefined,
    inputTokens: call.usage?.inputTokens,
    cachedInputTokens: call.usage?.inputTokenDetails.cacheReadTokens,
    cacheWriteTokens: info.cacheWriteTokens,
    outputTokens: call.usage?.outputTokens,
    reasoningTokens: call.usage?.outputTokenDetails.reasoningTokens,
    cost: info.cost ?? (typeof rawCost === "number" ? rawCost : undefined),
    error: call.error !== undefined ? describeError(call.error) : undefined,
  };

  for (const listener of listeners) {
    try {
      listener(record);
    } catch {
      // Telemetry must never take a turn down with it.
    }
  }
}
