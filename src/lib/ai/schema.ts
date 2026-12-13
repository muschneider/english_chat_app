import { z } from "zod";

/**
 * "This field may be null — and the model is allowed to just leave it out."
 *
 * Language models routinely omit a key entirely instead of writing `"x": null`,
 * especially deep inside a nested object. A bare `.nullable()` treats that as a
 * schema violation and throws away the whole turn — we measured a ~50% failure
 * rate on one kind of turn purely because a nested optional field went missing.
 *
 * `.default(null)` makes an absent key mean exactly what a written `null` means.
 * The parsed type is unchanged (`T | null`), so nothing downstream has to care.
 */
const maybe = <T extends z.ZodTypeAny>(schema: T) => schema.nullable().default(null);

/** Same idea for list fields: an omitted array means an empty one, not a failure. */
const maybeList = <T extends z.ZodTypeAny>(item: T) => z.array(item).default([]);

/** CEFR proficiency levels. The learner picks theirs in settings. */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const cefrLevelSchema = z.enum(CEFR_LEVELS);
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

/** Categories used to file the durable facts remembered about a learner. */
export const MEMORY_CATEGORIES = [
  "personal",
  "family",
  "work",
  "education",
  "preferences",
  "goals",
  "health",
  "other",
] as const;

/** A durable fact about the learner to remember across conversations. */
export const memoryUpdateSchema = z.object({
  key: z
    .string()
    .describe(
      "A stable snake_case slug identifying this durable fact, e.g. 'spouse', 'children', 'job', 'employer', 'city', 'hometown', 'pet', 'english_goal'. REUSE the same key to overwrite a fact that changed (e.g. moved city).",
    ),
  fact: z
    .string()
    .describe(
      "A short third-person statement of the fact, e.g. 'Is married to Maria', 'Works as a nurse', 'Lives in São Paulo', 'Has a dog named Rex'.",
    ),
  category: z.enum(MEMORY_CATEGORIES).describe("Which bucket this fact belongs to."),
});
export type MemoryUpdate = z.infer<typeof memoryUpdateSchema>;

/** One mistake in the learner's message. */
export const mistakeSchema = z.object({
  original: z
    .string()
    .describe("The wrong part, copied LITERALLY from the learner's message."),
  corrected: z.string().describe("That same part, fixed."),
  explanation: z
    .string()
    .describe(
      "Why it was wrong: one or two short, simple sentences, using only grammar ideas the learner knows at their level. A1/A2: written in the learner's own language; B1 and above: in English. English words quoted as examples always stay in English.",
    ),
});
export type Mistake = z.infer<typeof mistakeSchema>;

/** The correction of the learner's newest message. */
export const feedbackSchema = z.object({
  mistakes: maybeList(mistakeSchema).describe(
    "EVERY mistake in the message, in the order they appear: grammar, wrong words, unnatural expressions, spelling. Empty when the message is correct.",
  ),
  corrected: maybe(z.string()).describe(
    "The learner's WHOLE message, rewritten correctly and naturally, with only vocabulary and grammar at their level or below, keeping their meaning and as much of their wording as possible. Null when there are no mistakes.",
  ),
  naturalAlternative: maybe(z.string()).describe(
    "Only when the message is already correct: a more natural way to say the same thing, if it would genuinely help. Null otherwise — and always null when there are mistakes.",
  ),
});
export type Feedback = z.infer<typeof feedbackSchema>;

/**
 * Three ideas for the learner's next message. Each one defaults to empty, so
 * one the model skipped costs that option, not the whole turn.
 */
export const suggestionsSchema = z.object({
  answer: z
    .string()
    .default("")
    .describe("Option A — a natural, direct answer to the other person's newest message."),
  another: z
    .string()
    .default("")
    .describe(
      "Option B — a different answer to it, sharing an opinion or a personal experience.",
    ),
  question: z
    .string()
    .default("")
    .describe(
      "Option C — a natural question the learner could ask the other person, to keep the conversation going.",
    ),
});
export type Suggestions = z.infer<typeof suggestionsSchema>;

/**
 * Everything the app shows around a reply that isn't the reply itself, as ONE
 * structured object: the correction of what the learner wrote, and the ideas
 * for what they could write next.
 *
 * The reply is generated separately, as streamed free text — a model that has
 * to commit to a JSON structure from its first token can't put a single word
 * on screen until the whole object is done.
 */
export const panelsSchema = z.object({
  feedback: maybe(feedbackSchema).describe(
    "The correction of the_message_to_correct. Always fill it.",
  ),
  suggestions: maybe(suggestionsSchema).describe(
    "Three ways for the learner to answer the_reply_to_answer. Always fill it.",
  ),
  memoryUpdates: maybeList(memoryUpdateSchema).describe(
    "Durable personal facts about the LEARNER revealed in the_message_to_correct (spouse, children, job, employer, city, pets, goals, strong likes/dislikes…). Empty when nothing durable came up. Nothing about the other person.",
  ),
});
export type Panels = z.infer<typeof panelsSchema>;

/**
 * One reply of the conversation partner, as stored in `messages.payload` and
 * sent to the client: what they said, plus the panels that go around it.
 */
export interface PersonaTurn {
  /** What the persona said. */
  conversation: string;
  /**
   * The learner's level when this turn was written. The correction's
   * explanations are written in their own language at some levels, so the UI
   * reads this to know which — and an old message keeps rendering right even
   * after the learner changes level.
   */
  level: CEFRLevel;
  /** The learner message `feedback` judges, verbatim — shown as "Your sentence". */
  learnerMessage: string;
  /**
   * They SAID it, holding the microphone button, rather than typing it: the
   * message is a transcript. Absent on turns from before voice.
   */
  learnerSpoke?: boolean;
  /** Null only when the panels call failed; the reply itself still stands. */
  feedback: Feedback | null;
  suggestions: Suggestions | null;
  memoryUpdates: MemoryUpdate[];
}
