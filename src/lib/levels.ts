/**
 * The CEFR levels, and what the prompts and the screen ask of them.
 *
 * Client-safe, and free of zod on purpose: the level pickers and the
 * correction card import from here. Importing the same values from
 * lib/ai/schema.ts would ship the whole schema library to the browser with
 * them — measured: 289 KB of the /app page's 397 KB of its own JavaScript.
 */

/** CEFR proficiency levels. The learner picks theirs in settings. */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CEFRLevel = (typeof CEFR_LEVELS)[number];

/**
 * Levels at which the explanation of a mistake is written in the learner's own
 * language instead of English.
 *
 * A beginner cannot read the explanation of their own mistake in the language
 * they are failing to write — at A1/A2 an English explanation is one more thing
 * to decode, so it gets skipped and the correction teaches nothing. From B1 up
 * they can follow it, and reading the explanation in English is itself practice.
 *
 * This is the single source of truth for that rule: `prompt.ts` uses it to tell
 * the model which language to write in, and the UI uses it to decide whether
 * the "translate" button is still worth showing. The English being TAUGHT
 * (`original`, `corrected`, quoted examples, suggestions) always stays in
 * English regardless of level.
 */
export const NATIVE_EXPLANATION_LEVELS = ["A1", "A2"] as const satisfies readonly CEFRLevel[];

/** True when explanations for `level` are written in the learner's own language. */
export function explainsInNativeLanguage(level: CEFRLevel): boolean {
  return (NATIVE_EXPLANATION_LEVELS as readonly CEFRLevel[]).includes(level);
}

/*
 * The learner's level is exactly the one in their settings, and nothing moves
 * it on its own: the conversation must never get harder halfway through. These
 * helpers only answer "what is at or below this level, and what is just above
 * it" — the two lists the prompts use to keep every word at the learner's level.
 */

export function levelIndex(level: CEFRLevel): number {
  return CEFR_LEVELS.indexOf(level);
}

/** Every level from A1 up to and including `level`. */
export function levelsUpTo(level: CEFRLevel): CEFRLevel[] {
  return CEFR_LEVELS.slice(0, levelIndex(level) + 1);
}

/** The level right above `level`, or null at C2. */
export function nextLevel(level: CEFRLevel): CEFRLevel | null {
  return CEFR_LEVELS[levelIndex(level) + 1] ?? null;
}
