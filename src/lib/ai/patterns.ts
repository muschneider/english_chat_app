import type { PatternDrill } from "./schema";

/**
 * Turning a model-written practice drill into something the UI can grade.
 *
 * Two things can go wrong, and neither may ever break the panel:
 *
 *  1. **History.** Drills used to be plain strings ("Complete: I'm having ___
 *     dinner. (my)"), and thousands of them are already frozen inside
 *     `messages.payload` JSONB. Those rows are never migrated — they are read
 *     back exactly as they were written, so this module has to keep
 *     understanding them.
 *  2. **The model.** It may return two options instead of three, or an `answer`
 *     that does not appear among them.
 *
 * In both cases the drill degrades to `kind: "text"` and is shown as reading
 * material, which is precisely what the old panel did. Nothing is ever dropped
 * and no half-working quiz is ever rendered.
 */

/** A drill the learner can answer by clicking, and that we can grade. */
export interface QuizDrill {
  kind: "quiz";
  question: string;
  options: string[];
  /** Index into `options`. Always valid. */
  answerIndex: number;
  explanation: string;
}

/** A drill we can only display — legacy string, or one we cannot grade. */
export interface TextDrill {
  kind: "text";
  question: string;
}

export type NormalizedDrill = QuizDrill | TextDrill;

/**
 * Compare two answers the way a person would: ignoring case, surrounding
 * whitespace, quote flavour and trailing punctuation. The model routinely
 * writes `answer: "my dinner"` for the option `"my dinner."`, and refusing to
 * grade that would be pedantry at the learner's expense.
 */
function loosely(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[.,!?;:"']/g, "")
    .replace(/\s+/g, " ");
}

function asText(question: string): TextDrill {
  return { kind: "text", question };
}

/** Normalize ONE drill of unknown vintage. Returns null only for junk. */
function normalizeDrill(raw: unknown): NormalizedDrill | null {
  // Legacy shape: the whole drill was a single string.
  if (typeof raw === "string") {
    const question = raw.trim();
    return question ? asText(question) : null;
  }

  if (!raw || typeof raw !== "object") return null;

  const drill = raw as Partial<PatternDrill>;
  const question = typeof drill.question === "string" ? drill.question.trim() : "";
  if (!question) return null;

  const options = Array.isArray(drill.options)
    ? drill.options
        .filter((option): option is string => typeof option === "string")
        .map((option) => option.trim())
        .filter(Boolean)
    : [];
  const answer = typeof drill.answer === "string" ? drill.answer.trim() : "";

  // Fewer than two options is not a choice; no answer is not gradable.
  if (options.length < 2 || !answer) return asText(question);

  let answerIndex = options.findIndex((option) => option === answer);
  if (answerIndex === -1) {
    const target = loosely(answer);
    answerIndex = options.findIndex((option) => loosely(option) === target);
  }
  // The model named an answer that isn't on the list — showing the quiz would
  // mark every choice wrong, so show the question instead.
  if (answerIndex === -1) return asText(question);

  return {
    kind: "quiz",
    question,
    options,
    answerIndex,
    explanation:
      typeof drill.explanation === "string" ? drill.explanation.trim() : "",
  };
}

/** Normalize a whole `detectedPattern.drills` list, of any vintage. */
export function normalizeDrills(raw: unknown): NormalizedDrill[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(normalizeDrill)
    .filter((drill): drill is NormalizedDrill => drill !== null);
}
