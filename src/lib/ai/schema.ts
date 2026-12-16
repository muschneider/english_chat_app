import { z } from "zod";
import { CEFR_LEVELS, type CEFRLevel } from "@/lib/levels";

// The levels live in lib/levels.ts, where the browser can import them without
// zod. Re-exported for the server code that reads them next to the schemas.
export { CEFR_LEVELS, NATIVE_EXPLANATION_LEVELS, explainsInNativeLanguage } from "@/lib/levels";
export type { CEFRLevel } from "@/lib/levels";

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

export const cefrLevelSchema = z.enum(CEFR_LEVELS);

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
 *
 * `replyFocus` is never shown. It comes first so the model reads the reply
 * again right before writing the options — by then it has just spent the whole
 * correction on the learner's own message, and options written from there
 * drift back to it. It stays in the stored turn: when an option misses, it
 * shows what the model thought it was answering.
 */
export const suggestionsSchema = z.object({
  replyFocus: z
    .string()
    .default("")
    .describe(
      "Written FIRST, never shown: what the options respond to. The question the_reply_to_answer asks the learner, copied word for word — or, when it asks none, what it says, in a few words.",
    ),
  answer: z
    .string()
    .default("")
    .describe("Option A — the learner's real answer to replyFocus, with a detail or a reason."),
  another: z
    .string()
    .default("")
    .describe(
      "Option B — a genuinely different answer to replyFocus: the other choice, the other side, an opinion with a reason, or something that happened to them.",
    ),
  question: z
    .string()
    .default("")
    .describe(
      "Option C — a question the learner asks the other person back, about something else they said in the_reply_to_answer.",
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
    "Three things the learner could say back to the_reply_to_answer — their words, never the other person's. Always fill it.",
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
