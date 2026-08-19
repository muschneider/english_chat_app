/**
 * The conversation topics a learner can practice. A new conversation opens on a
 * RANDOM topic by default, but the learner may pick any of these explicitly.
 *
 * - `slug`  : stable identifier stored in `sessions.topic` (never translated).
 * - `pt`    : label shown in the (Portuguese) UI.
 * - `en`    : label injected into the English tutor prompt so the opening
 *             question is about this subject.
 * - `emoji` : small visual cue for the picker.
 */
export interface Topic {
  slug: string;
  pt: string;
  en: string;
  emoji: string;
}

export const TOPICS: readonly Topic[] = [
  { slug: "work", pt: "Trabalho", en: "work and career", emoji: "💼" },
  { slug: "travel", pt: "Viagens", en: "travel", emoji: "✈️" },
  { slug: "fitness", pt: "Academia", en: "gym and fitness", emoji: "🏋️" },
  { slug: "business", pt: "Negócios", en: "business", emoji: "📈" },
  { slug: "technology", pt: "Tecnologia", en: "technology", emoji: "💻" },
  { slug: "movies", pt: "Filmes", en: "movies", emoji: "🎬" },
  { slug: "books", pt: "Livros", en: "books", emoji: "📚" },
  { slug: "routine", pt: "Rotina", en: "daily routine", emoji: "⏰" },
  { slug: "food", pt: "Alimentação", en: "food and eating", emoji: "🍽️" },
  { slug: "culture", pt: "Cultura", en: "culture", emoji: "🎭" },
  { slug: "hobbies", pt: "Hobbies", en: "hobbies", emoji: "🎨" },
  {
    slug: "entrepreneurship",
    pt: "Empreendedorismo",
    en: "entrepreneurship",
    emoji: "🚀",
  },
  { slug: "finance", pt: "Finanças", en: "personal finance", emoji: "💰" },
  { slug: "philosophy", pt: "Filosofia", en: "philosophy", emoji: "🤔" },
  { slug: "psychology", pt: "Psicologia", en: "psychology", emoji: "🧠" },
  { slug: "family", pt: "Família", en: "family", emoji: "👨‍👩‍👧" },
  { slug: "dreams", pt: "Sonhos", en: "dreams and aspirations", emoji: "🌙" },
  { slug: "goals", pt: "Objetivos", en: "personal goals", emoji: "🎯" },
  {
    slug: "job_interview",
    pt: "Entrevista de emprego",
    en: "a job interview (practice as if in one)",
    emoji: "🧑‍💼",
  },
] as const;

const BY_SLUG = new Map(TOPICS.map((t) => [t.slug, t]));

/** The set of valid topic slugs, handy for request validation. */
export const TOPIC_SLUGS = TOPICS.map((t) => t.slug);

export function isTopicSlug(value: unknown): value is string {
  return typeof value === "string" && BY_SLUG.has(value);
}

export function getTopic(slug: string | null | undefined): Topic | null {
  if (!slug) return null;
  return BY_SLUG.get(slug) ?? null;
}

/** Pick a random topic slug (used when a conversation starts with no choice). */
export function randomTopicSlug(): string {
  const i = Math.floor(Math.random() * TOPICS.length);
  return TOPICS[i].slug;
}

/** The English label to feed the tutor, or a neutral fallback. */
export function topicEnLabel(slug: string | null | undefined): string {
  return getTopic(slug)?.en ?? "everyday life";
}

/** The Portuguese label to show in the UI, or a neutral fallback. */
export function topicPtLabel(slug: string | null | undefined): string {
  return getTopic(slug)?.pt ?? "Conversa livre";
}

// ---------------------------------------------------------------------------
// Custom subjects
//
// Beyond the curated list above, a learner can type their own subject and,
// optionally, some context about it ("tomorrow I present the Q3 numbers to a
// client who already said no once"). That free text is stored on the session
// and injected into every prompt of the conversation, so the tutor opens on
// something that actually matters to them instead of a generic topic.
//
// It is written by a Brazilian learner, so it usually arrives in Portuguese.
// The prompt builders flag it as such; the tutor still answers only in English.
// ---------------------------------------------------------------------------

/** Hard caps, so free text can neither blow up the prompt nor the DB row. */
export const CUSTOM_TOPIC_MAX = 80;
export const TOPIC_CONTEXT_MAX = 600;

/** What the picker sends when the learner starts a new conversation. */
export interface NewConversationTopic {
  /** A slug from TOPICS. Ignored when `customTopic` is present. */
  topic?: string;
  /** A subject in the learner's own words. Takes precedence over `topic`. */
  customTopic?: string;
  /** Optional extra background about that subject. */
  topicContext?: string;
}

/**
 * Normalize a free-text subject: single line, collapsed whitespace, capped.
 * Returns `undefined` for anything that is not usable text, which is what makes
 * the caller fall back to a slug (or a random topic).
 */
export function sanitizeCustomTopic(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.replace(/\s+/g, " ").trim().slice(0, CUSTOM_TOPIC_MAX);
  return clean.length > 0 ? clean : undefined;
}

/**
 * Normalize the optional context. Line breaks are kept (the learner may write a
 * few short lines) but runs of blank lines and trailing space are not.
 */
export function sanitizeTopicContext(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, TOPIC_CONTEXT_MAX);
  return clean.length > 0 ? clean : undefined;
}
