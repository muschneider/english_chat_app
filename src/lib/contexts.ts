/**
 * CONVERSATION CONTEXTS: conversations the learner sets up themselves.
 *
 * In /settings the learner writes, like a prompt, who the other person is,
 * where they are and what's going on. "+ Nova" offers each context next to
 * Random. A conversation started from one still gets a persona of its own,
 * written by the model from what the learner wrote (the "brief", see
 * lib/ai/persona.ts), with everything the brief leaves open rolled at random —
 * so the same context gives a different person each time.
 *
 * Client-safe: no server imports.
 */

/** Shared by the settings form and the server-side validation. */
export const CONTEXT_LIMITS = {
  /** The name shown in the "+ Nova" menu. */
  name: 60,
  /** Long enough to say who and where. */
  promptMin: 10,
  /** The prompt goes to the model on every turn of the conversation. */
  promptMax: 4000,
  /** Keeps the "+ Nova" menu a menu. */
  perUser: 30,
} as const;

/** A context as the settings page edits it. */
export interface ConversationContextView {
  id: string;
  name: string;
  prompt: string;
}

/** A context as the "+ Nova" menu offers it. */
export interface ContextOption {
  id: string;
  name: string;
  /** The start of the prompt, on one line. */
  preview: string;
}

export function toContextOption(context: ConversationContextView): ContextOption {
  return {
    id: context.id,
    name: context.name,
    preview: context.prompt.replace(/\s+/g, " ").trim().slice(0, 140),
  };
}

/** What the create and update actions answer with. */
export type ContextActionResult =
  | { ok: true; context: ConversationContextView }
  | { ok: false; error: string };
