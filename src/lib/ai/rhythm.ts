import type { ModelMessage } from "ai";

/**
 * WHETHER THE PERSON ASKS A QUESTION — decided here, in code, every turn.
 *
 * People talking don't end everything they say with a question. They react,
 * tell something of their own, give an opinion, and let the other person pick
 * it up. Told to ask "in about three messages out of four", the model asked in
 * every single one: each reply is written from scratch, with no way of knowing
 * which of the four this one is, so a rule about HOW OFTEN collapses into its
 * most likely case — and a chat model's most likely ending is a question. Its
 * own replies in the history then teach it the habit all over again.
 *
 * So the rhythm is kept here, read from the transcript itself, and the chat
 * model gets one plain order for the reply it's about to write, right after
 * the transcript (`buildThisReplyNote` in prompt.ts): ask, or don't.
 */

/** What the persona's next reply does: ask the learner one question, or none. */
export type QuestionMove = "ask" | "dont-ask";

/**
 * How often an ordinary turn asks. Higher than the one reply in three this
 * aims at, because the reply right after a question never asks: worked
 * through, with MAX_QUIET below, 0.4 here comes out at about one in three.
 */
const ASK_RATE = 0.4;

/** Replies in a row without a question before the next one asks anyway. */
const MAX_QUIET = 3;

/**
 * Whether the reply to `history` — the transcript so far, ending with the
 * learner's newest message, as the chat call gets it — asks a question.
 *
 * In order:
 *   1. They asked something: answer it, and ask nothing back.
 *   2. They gave almost nothing ("yes", "ok", "I don't know"): ask. A
 *      question is the easiest thing to answer.
 *   3. The last reply asked: this one doesn't. Never two in a row.
 *   4. The last MAX_QUIET replies asked nothing: this one asks, so the
 *      conversation doesn't run dry.
 *   5. Otherwise, a draw at ASK_RATE.
 *
 * Read from what was actually said, so it corrects itself: a reply that asked
 * when it was told not to counts as a question on the next turn.
 *
 * Pure, apart from `random`.
 */
export function chooseQuestionMove(
  history: readonly ModelMessage[],
  random: () => number = Math.random,
): QuestionMove {
  const last = history.at(-1);
  const learner = last?.role === "user" ? textOf(last) : "";
  const replies = history.filter((message) => message.role === "assistant").map(textOf);

  if (asksSomething(learner)) return "dont-ask";
  // Before the person has said anything, a short message is just a hello.
  if (replies.length > 0 && givesLittle(learner)) return "ask";
  if (replies.at(-1)?.includes("?")) return "dont-ask";
  if (quietStreak(replies) >= MAX_QUIET) return "ask";
  return random() < ASK_RATE ? "ask" : "dont-ask";
}

function textOf(message: ModelMessage): string {
  return typeof message.content === "string" ? message.content.trim() : "";
}

/** Straight apostrophes and single spaces, so the patterns below stay simple. */
function normalize(text: string): string {
  return text.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
}

/**
 * How a question starts, for one typed without its question mark — learners
 * often leave it out: "do you like it here", "where is your office". Only
 * openers that can't start a statement: "when I was a child…" isn't a
 * question, and neither is the Brazilian "is very good" (it's very good).
 *
 * A wrong guess costs little either way: a reply that answers and doesn't ask
 * back, or one that asks.
 */
const QUESTION_OPENER =
  /^(?:(?:what|where|when|why|how|who|which)(?:'s|\s(?:do|does|did|is|are|was|were|can|could|will|would|should))|(?:do|does|did|is|are|was|were|can|could|will|would|should|have|has)\s(?:you|i|it|he|she|we|they|there|this|that)|(?:and|what about|how about)\syou)\b/i;

/** Did the learner ask the person something? */
function asksSomething(text: string): boolean {
  if (text.includes("?")) return true;
  return normalize(text)
    .split(/[.,;:!\n]+/)
    .some((part) => QUESTION_OPENER.test(part.trim()));
}

/** "I don't know" and the like: an answer with nothing in it to pick up. */
const NOTHING_TO_ADD = /^(?:i (?:don't|dont|do not) know|i'?m not sure|i am not sure)[\s.!…]*$/i;

/** A message with nothing in it to pick up: "yes", "ok", "I don't know". */
function givesLittle(text: string): boolean {
  const clean = normalize(text);
  const words = clean.split(" ").filter((word) => /\p{L}/u.test(word));
  return words.length <= 2 || NOTHING_TO_ADD.test(clean);
}

/** How many of the persona's latest replies, in a row, asked nothing. */
function quietStreak(replies: readonly string[]): number {
  let quiet = 0;
  for (let i = replies.length - 1; i >= 0 && !replies[i].includes("?"); i--) quiet++;
  return quiet;
}
