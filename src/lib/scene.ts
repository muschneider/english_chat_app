/**
 * What the screen is allowed to know about the person on the other side.
 *
 * The learner is meant to discover who they're talking to by talking: name,
 * age, looks, work and everything else come out in the conversation. So the
 * client only ever gets the place and the scene, plus the first name — which
 * the UI keeps hidden until the person has actually said it (`mentionsName`) —
 * and the gender, which it never shows.
 *
 * Client-safe: no server imports, no seed data.
 */
export interface SceneView {
  /** Shown in the header only once the person has said it in the chat. */
  personaName: string;
  /**
   * Never shown. For when their own voice can't be had and the browser reads
   * their line instead (lib/voice/player.ts): a woman still has to sound like
   * a woman, and a man like a man.
   */
  gender: "female" | "male";
  place: {
    emoji: string;
    /** Portuguese label, e.g. "Cafeteria". */
    label: string;
  };
  /** The situation the learner starts from, in English at their level. */
  text: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Does `text` contain `name` as a word of its own?
 *
 * Unicode-aware on purpose: `\b` only knows ASCII letters, so "José" or "Zoë"
 * would never match with it.
 */
export function mentionsName(text: string, name: string): boolean {
  const clean = name.trim();
  if (!clean) return false;
  return new RegExp(`(^|[^\\p{L}])${escapeRegExp(clean)}($|[^\\p{L}])`, "iu").test(text);
}
