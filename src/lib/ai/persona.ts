import { z } from "zod";
import type { Daypart } from "@/lib/time";
import { mentionsName, type SceneView } from "@/lib/scene";
import {
  FALLBACK_NAMES,
  HOBBIES,
  HOME_WEIGHTS,
  HOMES,
  NAME_INITIALS,
  PERSONALITY_TRAITS,
  PLACES,
  PROFESSIONS,
  type Home,
  type Place,
} from "./persona-seeds";

/**
 * WHO THE LEARNER IS TALKING TO.
 *
 * Every conversation is with a different, made-up person, met in an everyday
 * place — a coffee shop, a gym, an airport gate, a friend's party. The learner
 * doesn't pick them and isn't told who they are: they discover it by talking.
 *
 * A persona is built in two halves, on purpose:
 *
 *   1. The ROLL (`rollPersonaSeed`): gender, age, home, work, personality,
 *      hobbies and the meeting place, picked with real randomness from the
 *      lists in persona-seeds.ts and kept clear of the learner's recent
 *      personas. This is what guarantees variety — models asked for "a random
 *      person" keep inventing the same one.
 *   2. The STORY (`personaDetailsSchema`): one model call turns the roll into a
 *      believable human being — looks, background, what's going on in their
 *      life, opinions, how they talk — and writes the scene the learner reads.
 *
 * The result is stored on the conversation (`sessions.persona`) and handed to
 * the chat model on every turn. That fixed character sheet is what keeps them
 * the same person from the first message to the last: without it, the model
 * reinvents a slightly different person every turn and can never have a real
 * opinion, a running joke or a life.
 *
 * The learner can also describe the conversation themselves — a context in
 * /settings (lib/contexts.ts), written like a prompt: who the other person is,
 * where they are, what's going on. Then the model writes the persona from that
 * BRIEF instead (`briefPersonaDetailsSchema`), and the roll only suggests what
 * the brief leaves open, so the same brief still gives a different person
 * each time. The brief is stored with the persona and goes to the chat on
 * every turn, where it wins over the rest of the sheet.
 */

export type Gender = "female" | "male";

/** The random half of a persona. */
export interface PersonaSeed {
  gender: Gender;
  /** 25–65, inclusive. */
  age: number;
  home: Home;
  profession: string;
  traits: string[];
  hobbies: string[];
  place: Place;
  /** A nudge for the name, not a rule. */
  nameInitial: string;
  /** First names of the learner's recent personas: never reused. */
  avoidNames: string[];
}

/** The half the model writes around the roll. */
export const personaDetailsSchema = z.object({
  name: z
    .string()
    .describe(
      "A realistic FIRST name only, fitting their age, gender and where they're from.",
    ),
  appearance: z
    .string()
    .describe("2–3 sentences: body, face, hair and hairstyle, today's clothes, general style."),
  personality: z
    .string()
    .describe(
      "2–3 sentences: how the rolled traits actually show — habits, quirks, what makes them laugh, what annoys them.",
    ),
  background: z
    .string()
    .describe(
      "3–4 sentences: where they grew up, family, how they got into their work, who they live with now — and, if they don't live in the US, why their English sounds American.",
    ),
  interests: z
    .string()
    .describe(
      "2–3 sentences: the rolled hobbies with specifics (since when, how good they are, one story), plus one or two other interests.",
    ),
  currentLife: z
    .string()
    .describe(
      "Three concrete things going on in their life right now — good, bad or funny — they might bring up.",
    ),
  opinions: z
    .string()
    .describe(
      "Three everyday opinions they hold and will defend (food, movies, sports, city life…), at least one a bit unpopular.",
    ),
  speakingStyle: z
    .string()
    .describe(
      "1–2 sentences: how they talk — rhythm, humor, little habits. Nothing about difficulty or vocabulary.",
    ),
  situation: z
    .string()
    .describe(
      "1–2 sentences, private to the person: what they are doing at the place right now, and why they're there.",
    ),
  scene: z
    .string()
    .describe(
      "Shown to the LEARNER before they say anything: 2–3 short sentences in the second person that set the place and the moment. Never their name, age, gender, looks or job — only 'someone' / 'the person'.",
    ),
});
export type PersonaDetails = z.infer<typeof personaDetailsSchema>;

/** The whole character, as stored in `sessions.persona`. */
export interface Persona {
  name: string;
  gender: Gender;
  /**
   * The ElevenLabs voice they speak with (lib/ai/voice.ts): drawn at random
   * from their gender's when the conversation starts (`rollVoice`), and kept to
   * the end. Absent on people from before voices were drawn, who keep the one
   * they always had (`voiceFor`).
   */
  voice?: string;
  age: number;
  city: string;
  country: string;
  profession: string;
  appearance: string;
  personality: string;
  background: string;
  interests: string;
  currentLife: string;
  opinions: string;
  speakingStyle: string;
  place: Pick<Place, "id" | "emoji" | "label" | "en">;
  /** What the persona is doing at the place — theirs, never shown. */
  situation: string;
  /** What the learner was told about the moment — shown on the scene card. */
  scene: string;
  /**
   * The brief this persona was written from, verbatim — absent on Random ones.
   * A copy, not a reference: editing or deleting the context later never
   * changes a conversation that already started.
   */
  brief?: string;
}

/** One of the learner's contexts, as a persona is written from it. */
export interface PersonaBrief {
  /** The context's name, e.g. "Entrevista de emprego": shown where a place's label goes. */
  label: string;
  /** What the learner wrote: who the other person is, where, what's going on. */
  text: string;
}

/**
 * What the model writes for a persona from a brief: all of it. The brief
 * decides whatever it mentions and the roll is only a suggestion for the rest,
 * so even the rolled facts come back from the model, kept or replaced.
 *
 * Ordered for the model, which writes top to bottom: who they are comes first,
 * because the name, the looks and the story all depend on it.
 */
export const briefPersonaDetailsSchema = z.object({
  gender: z
    .enum(["female", "male"])
    .describe("What the brief says or implies; if it says nothing, the rolled one."),
  age: z
    .number()
    .describe("In years. What the brief says or implies; if it says nothing, the rolled one."),
  city: z
    .string()
    .describe(
      "Where they live now: like 'Austin, Texas' in the US or Canada, just the city ('Osaka') elsewhere.",
    ),
  country: z.string().describe("The country they live in now, like 'USA' or 'Japan'."),
  profession: z
    .string()
    .describe("What they do for a living, in a few words, like 'nurse' or 'retired bus driver'."),
  name: z
    .string()
    .describe("A realistic FIRST name only. If the brief names them, that first name."),
  appearance: personaDetailsSchema.shape.appearance,
  personality: z
    .string()
    .describe(
      "2–3 sentences: how their personality shows — what the brief says, plus the rolled traits that fit — habits, quirks, what makes them laugh, what annoys them.",
    ),
  background: personaDetailsSchema.shape.background,
  interests: z
    .string()
    .describe(
      "2–3 sentences: their hobbies — the brief's, or the rolled ones that fit — with specifics (since when, how good they are, one story), plus one or two other interests.",
    ),
  currentLife: personaDetailsSchema.shape.currentLife,
  opinions: personaDetailsSchema.shape.opinions,
  speakingStyle: personaDetailsSchema.shape.speakingStyle,
  place: z
    .string()
    .describe(
      "Where the conversation happens, in a few English words, like 'a hospital waiting room'.",
    ),
  placeEmoji: z.string().describe("ONE emoji for that place."),
  situation: z
    .string()
    .describe(
      "1–2 sentences, private to the person: what they are doing there right now and why — and how they know the learner, if they do.",
    ),
  scene: z
    .string()
    .describe(
      "Shown to the LEARNER before they say anything: 2–3 short sentences in the second person that set the place and the moment the brief describes. Nothing about the person that the brief doesn't say — but their name when the learner already knows them, and never when they're meeting for the first time.",
    ),
});
export type BriefPersonaDetails = z.infer<typeof briefPersonaDetailsSchema>;

/** A brief's place isn't one of PLACES: it's wherever the brief says. */
const BRIEF_PLACE_ID = "brief";
const BRIEF_EMOJI = "💬";
/** The scene when the model wrote none: true for any brief, and easy to read. */
const BRIEF_FALLBACK_SCENE = "You are in the situation you described.";

/** How far back each kind of repeat is avoided, in conversations. */
const AVOID_RECENT = {
  names: 20,
  places: 4,
  cities: 6,
  professions: 10,
} as const;

/** Above this age a rolled profession may come back as a retired one. */
const RETIREMENT_AGE = 62;

export interface RollOptions {
  /** The learner's local part of the day: only places that make sense then. */
  daypart?: Daypart;
  /** The learner's previous personas, newest first. */
  recent?: readonly Persona[];
  /** Injectable for tests; defaults to Math.random. */
  random?: () => number;
}

/** Roll the random half of a new persona. Pure, apart from `random`. */
export function rollPersonaSeed({
  daypart,
  recent = [],
  random = Math.random,
}: RollOptions = {}): PersonaSeed {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];

  /** Prefer items not seen recently; fall back to all of them rather than none. */
  const pickFresh = <T>(items: readonly T[], isStale: (item: T) => boolean): T => {
    const fresh = items.filter((item) => !isStale(item));
    return pick(fresh.length > 0 ? fresh : items);
  };

  const pickDistinct = <T>(items: readonly T[], count: number): T[] => {
    const pool = [...items];
    const picked: T[] = [];
    while (picked.length < count && pool.length > 0) {
      picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    }
    return picked;
  };

  const recentPlaces = new Set(recent.slice(0, AVOID_RECENT.places).map((p) => p.place.id));
  const recentCities = new Set(recent.slice(0, AVOID_RECENT.cities).map((p) => p.city));
  const recentJobs = recent.slice(0, AVOID_RECENT.professions).map((p) => p.profession);

  const openNow = daypart ? PLACES.filter((p) => p.when.includes(daypart)) : PLACES;
  const place = pickFresh(openNow.length > 0 ? openNow : PLACES, (p) => recentPlaces.has(p.id));

  const region = random();
  const homes =
    region < HOME_WEIGHTS.us
      ? HOMES.us
      : region < HOME_WEIGHTS.us + HOME_WEIGHTS.canada
        ? HOMES.canada
        : HOMES.world;
  const home = pickFresh(homes, (h) => recentCities.has(h.city));

  const age = 25 + Math.floor(random() * 41);
  const job = pickFresh(PROFESSIONS, (p) => recentJobs.some((recentJob) => recentJob.includes(p)));
  const profession = age >= RETIREMENT_AGE && random() < 0.4 ? `retired ${job}` : job;

  return {
    gender: random() < 0.5 ? "female" : "male",
    age,
    home,
    profession,
    traits: pickDistinct(PERSONALITY_TRAITS, 2),
    hobbies: pickDistinct(HOBBIES, 2),
    place,
    nameInitial: pick(NAME_INITIALS),
    avoidNames: [...new Set(recent.slice(0, AVOID_RECENT.names).map((p) => p.name))],
  };
}

/**
 * A complete persona from the roll alone, for when the model can't be reached.
 *
 * Flat compared with a written one, but a learner who pressed "Nova" gets a
 * conversation instead of an error. The story says they grew up in the US, so
 * an American first name fits wherever they live now.
 */
export function fallbackPersonaDetails(
  seed: PersonaSeed,
  random: () => number = Math.random,
): PersonaDetails {
  const avoid = new Set(seed.avoidNames.map((n) => n.toLowerCase()));
  const names = FALLBACK_NAMES[seed.gender].filter((n) => !avoid.has(n.toLowerCase()));
  const pool = names.length > 0 ? names : FALLBACK_NAMES[seed.gender];
  const preferred = pool.filter((n) => n.startsWith(seed.nameInitial));
  const choices = preferred.length > 0 ? preferred : pool;
  const name = choices[Math.floor(random() * choices.length)];

  const livesInUs = seed.home.country === "USA";
  return {
    name,
    appearance: "Medium height, dressed casually for the day, with a friendly face.",
    personality: `${capitalize(seed.traits.join(" and "))}.`,
    background: livesInUs
      ? `Grew up in the US and lives in ${seed.home.city}, working as a ${seed.profession}.`
      : `Grew up in the US and moved to ${seed.home.city}, ${seed.home.country}, years ago. Works there as a ${seed.profession}.`,
    interests: `Loves ${seed.hobbies.join(" and ")}.`,
    currentLife: `A normal week: work, errands, and some time for ${seed.hobbies[0]}.`,
    opinions: "Has strong opinions about food and movies, and enjoys a friendly argument.",
    speakingStyle: "Friendly and direct.",
    situation: `Is at ${seed.place.en}, just like the learner.`,
    scene: seed.place.fallbackScene,
  };
}

/** Merge the roll and the story into the character that gets stored. */
export function buildPersona(seed: PersonaSeed, details: PersonaDetails): Persona {
  const name = firstName(details.name) || fallbackPersonaDetails(seed).name;
  const scene = details.scene.trim();
  return {
    name,
    gender: seed.gender,
    age: seed.age,
    city: seed.home.city,
    country: seed.home.country,
    profession: seed.profession,
    appearance: details.appearance.trim(),
    personality: details.personality.trim(),
    background: details.background.trim(),
    interests: details.interests.trim(),
    currentLife: details.currentLife.trim(),
    opinions: details.opinions.trim(),
    speakingStyle: details.speakingStyle.trim(),
    place: {
      id: seed.place.id,
      emoji: seed.place.emoji,
      label: seed.place.label,
      en: seed.place.en,
    },
    situation: details.situation.trim(),
    // The scene is the one thing the learner reads before they've met the
    // person. If the model let the name slip into it, the plain version of the
    // place goes out instead of a spoiler.
    scene: scene && !mentionsName(scene, name) ? scene : seed.place.fallbackScene,
  };
}

/**
 * A persona for a brief from the roll alone, for when the model can't be
 * reached. It knows nothing of the brief — but the brief goes to the chat on
 * every turn and wins over this sheet (see `buildChatSystem`), so the
 * conversation still follows it.
 */
export function fallbackBriefPersonaDetails(
  seed: PersonaSeed,
  random: () => number = Math.random,
): BriefPersonaDetails {
  return {
    ...fallbackPersonaDetails(seed, random),
    gender: seed.gender,
    age: seed.age,
    city: seed.home.city,
    country: seed.home.country,
    profession: seed.profession,
    place: "wherever the learner's brief says",
    placeEmoji: BRIEF_EMOJI,
    situation: "Is exactly where the learner's brief says, doing what it says.",
    scene: BRIEF_FALLBACK_SCENE,
  };
}

/** Merge a brief and what the model wrote from it into the character that gets stored. */
export function buildBriefPersona(
  seed: PersonaSeed,
  details: BriefPersonaDetails,
  brief: PersonaBrief,
): Persona {
  return {
    // A spare name of THEIR gender: the brief may have changed the rolled one,
    // and the name has to go with the voice.
    name: firstName(details.name) || fallbackPersonaDetails({ ...seed, gender: details.gender }).name,
    gender: details.gender,
    age: Number.isFinite(details.age) && details.age > 0 ? Math.round(details.age) : seed.age,
    city: details.city.trim() || seed.home.city,
    country: details.country.trim() || seed.home.country,
    profession: details.profession.trim() || seed.profession,
    appearance: details.appearance.trim(),
    personality: details.personality.trim(),
    background: details.background.trim(),
    interests: details.interests.trim(),
    currentLife: details.currentLife.trim(),
    opinions: details.opinions.trim(),
    speakingStyle: details.speakingStyle.trim(),
    place: {
      id: BRIEF_PLACE_ID,
      emoji: firstEmoji(details.placeEmoji) ?? BRIEF_EMOJI,
      label: brief.label,
      en: details.place.trim() || "wherever the learner's brief says",
    },
    situation: details.situation.trim(),
    // Unlike a Random scene, this one may say their name: when the brief has
    // the learner already knowing them, hiding it would be the odd thing.
    scene: details.scene.trim() || BRIEF_FALLBACK_SCENE,
    brief: brief.text,
  };
}

/** What the client gets about a persona (see lib/scene.ts). */
export function toSceneView(persona: Persona): SceneView {
  return {
    personaName: persona.name,
    gender: persona.gender,
    place: { emoji: persona.place.emoji, label: persona.place.label },
    text: persona.scene,
  };
}

/**
 * The first name, alone. Models asked for a first name still hand back a full
 * name now and then, and the UI matches the name against what the persona says
 * ("I'm Keiko") to decide when it's been revealed.
 */
function firstName(value: string): string {
  return value.trim().split(/\s+/)[0]?.replace(/[^\p{L}'-]/gu, "") ?? "";
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The first character of `value` if it is an emoji (a flag or a ZWJ sequence included). */
function firstEmoji(value: string): string | null {
  const [first] = new Intl.Segmenter("en", { granularity: "grapheme" }).segment(value.trim());
  return first && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(first.segment)
    ? first.segment
    : null;
}
