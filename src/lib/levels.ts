import { CEFR_LEVELS, type CEFRLevel } from "@/lib/ai/schema";

/**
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
