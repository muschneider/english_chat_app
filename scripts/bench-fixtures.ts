/**
 * Conversations the model benchmark replays (see bench-models.ts).
 *
 * Each one is a realistic slice of a chat with a Brazilian learner, frozen at
 * the moment the learner hits send: the transcript so far, their newest
 * message, and what the app's state would say about them. The errors in the
 * newest message are labelled, so a model's corrections can be scored instead
 * of eyeballed.
 *
 * None of the learner lines echo the examples inside the prompts — a model
 * that recites a prompt example back would otherwise look great here.
 *
 * Every fixture talks to the same persona, BENCH_PERSONA: Sam, the fixed tutor
 * the app had before random personas. The transcripts were written in his
 * voice, so he is the one character they stay true to.
 */
import type { Persona } from "../src/lib/ai/persona";
import type { CEFRLevel } from "../src/lib/ai/schema";

export const BENCH_PERSONA: Persona = {
  name: "Sam",
  gender: "male",
  age: 34,
  city: "Lisbon",
  country: "Portugal",
  profession: "product designer",
  appearance:
    "Tall and thin, with messy brown hair and a short beard. Wears a faded denim jacket over a gray T-shirt, and old running shoes.",
  personality:
    "Warm, curious and a bit dry. Teases gently and laughs at himself first. Would rather ask one real question than five polite ones.",
  background:
    "Grew up in Portland, Oregon. Moved to Lisbon four years ago and works remotely as a product designer for a US company. Lives in a small apartment with a loud gray cat called Pepper.",
  interests:
    "Runs three times a week, badly and reluctantly. Coffee is his one snobbery — he owns a scale for it. Is learning Portuguese and is genuinely bad at it.",
  currentLife:
    "Pepper keeps walking across his keyboard during meetings. He just booked a trip to Porto and regrets the 6 a.m. flight. His landlord still hasn't fixed the shower.",
  opinions:
    "Pineapple on pizza is fine, actually. Most sci-fi movies peak in the first 40 minutes. Morning people are suspicious.",
  speakingStyle: "Short sentences. Reacts before he continues. Says 'honestly' a lot.",
  place: { id: "coffee_shop", emoji: "☕", label: "Cafeteria", en: "a busy coffee shop" },
  situation: "Working on his laptop with his third coffee, avoiding a design review.",
  scene:
    "You are in a busy coffee shop. The only free seat is at a table with someone who is working on a laptop.",
};

export interface ExpectedError {
  /** What the mistake is, for the report. */
  label: string;
  /**
   * Fragments of the learner's message that a correct `original` would
   * contain or be contained in. Any one is enough.
   */
  anyOf: string[];
}

export interface Fixture {
  id: string;
  level: CEFRLevel;
  name: string;
  memories: { key: string; fact: string; category: "personal" | "family" | "work" | "preferences" }[];
  daypart: "morning" | "afternoon" | "evening" | "night";
  weekday: string;
  /** The transcript before the newest message, oldest first. Empty on a first reply. */
  history: { role: "user" | "assistant"; content: string }[];
  /** The message the learner just sent: what Sam replies to and feedback judges. */
  learnerMessage: string;
  /**
   * A fixed reply from Sam, so every model's panels are judged on the same
   * input instead of on its own chat line.
   */
  samReply: string;
  /** The mistakes a good teacher must catch in `learnerMessage`. */
  expected: ExpectedError[];
  /**
   * Fragments no suggestion may contain: each one means an option was
   * written as Sam's next line, or asked Sam about the learner's own life.
   */
  offTrack?: string[];
}

export const FIXTURES: Fixture[] = [
  {
    id: "a1-free-time",
    level: "A1",
    name: "Lucas",
    memories: [{ key: "city", fact: "Lives in Recife", category: "personal" }],
    daypart: "morning",
    weekday: "Saturday",
    history: [
      {
        role: "assistant",
        content:
          "Morning! Pepper knocked my coffee off the desk, so it's a slow start here. What do you usually do on Saturdays?",
      },
      { role: "user", content: "Hello Sam. In saturday I sleep a lot and after I go to the park." },
      {
        role: "assistant",
        content: "Sleeping a lot sounds perfect. I went running this morning, very slowly. What do you do at the park?",
      },
    ],
    learnerMessage:
      "I play football with my friends. I have 25 years and I like very much play in the park because is near my house.",
    samReply:
      "Nice! I'm terrible at football, honestly. What's your favorite thing about playing with them?",
    expected: [
      { label: "age with 'have' (I am 25)", anyOf: ["have 25 years", "I have 25"] },
      { label: "like + verb (like playing)", anyOf: ["like very much play", "very much play", "like very much"] },
      { label: "missing subject (it is near)", anyOf: ["because is near", "is near"] },
    ],
  },
  {
    id: "a2-food",
    level: "A2",
    name: "Ana",
    memories: [{ key: "mother", fact: "Learned to cook with her mother", category: "family" }],
    daypart: "afternoon",
    weekday: "Tuesday",
    history: [
      {
        role: "assistant",
        content:
          "I tried to make pão de queijo and it came out flat as a pancake. What's something you cook really well?",
      },
      { role: "user", content: "I cook very well feijoada, my mother teach me when I was a child." },
      {
        role: "assistant",
        content: "Okay, feijoada is serious business. I'm impressed. When do you usually make it?",
      },
    ],
    learnerMessage:
      "Normally in the sundays. Last week I make for my family and everybody eat a lot, it was a big success.",
    samReply:
      "Ha, that's how you know it worked. My family would never sit still that long for one dish. What's the hardest part of making it?",
    expected: [
      { label: "on Sundays", anyOf: ["in the sundays", "the sundays"] },
      { label: "past simple (made)", anyOf: ["I make"] },
      { label: "past simple (ate)", anyOf: ["everybody eat"] },
    ],
  },
  {
    id: "b1-work-deep",
    level: "B1",
    name: "Mauro",
    memories: [
      { key: "job", fact: "Works as a backend developer", category: "work" },
      { key: "children", fact: "Has a son", category: "family" },
    ],
    daypart: "evening",
    weekday: "Friday",
    history: [
      {
        role: "assistant",
        content: "Happy Friday! I survived a three-hour design review, barely. How's work treating you this week?",
      },
      { role: "user", content: "Hi Sam! This week was crazy. My manager want everything for yesterday." },
      { role: "assistant", content: "Ugh, the classic 'for yesterday'. What kind of work does your team do?" },
      {
        role: "user",
        content: "We develop a app for a bank. I work as backend developer, I am responsible of the payments part.",
      },
      {
        role: "assistant",
        content: "Payments, so if something breaks, people notice fast. What's the most stressful part of it?",
      },
      {
        role: "user",
        content:
          "When the system fall in the night, someone need to wake up and fix. Last month it happened two times with me.",
      },
      {
        role: "assistant",
        content: "Oof, that sounds brutal. I'd be a zombie the next day. How do you recover after a night like that?",
      },
      {
        role: "user",
        content: "I drink a lot of coffee and I try to sleep early, but my son wake up very early too, so is difficult.",
      },
      { role: "assistant", content: "The coffee plan I understand very well. How old is your son?" },
      { role: "user", content: "He have 4 years. He is very energetic, he never stop." },
      {
        role: "assistant",
        content: "Four is peak energy, I've heard. Pepper is the same at 6am. What do you two like to do together?",
      },
    ],
    learnerMessage:
      "We like to go to the park and ride bike. I am working in this company since 2019, but I think I need a new challenge, my boss don't listen the team.",
    samReply:
      "Wait, since 2019? That's a long run. If you could switch tomorrow, what kind of project would actually get you excited again?",
    expected: [
      {
        label: "present perfect continuous with since",
        anyOf: ["I am working in this company since", "am working in this company", "I am working"],
      },
      { label: "third person -s (doesn't)", anyOf: ["boss don't", "don't listen"] },
      { label: "listen to", anyOf: ["listen the team"] },
    ],
  },
  {
    id: "b2-travel",
    level: "B2",
    name: "Carla",
    memories: [{ key: "partner", fact: "Has a boyfriend", category: "family" }],
    daypart: "night",
    weekday: "Wednesday",
    history: [
      {
        role: "assistant",
        content:
          "I finally booked my trip to Porto and immediately regretted the 6am flight. Where's the last place you traveled to?",
      },
      {
        role: "user",
        content: "I went to Chile last year with my boyfriend, we spent ten days between Santiago and the Atacama desert.",
      },
      {
        role: "assistant",
        content: "The Atacama! I've only seen photos and it already looks unreal. What surprised you most there?",
      },
    ],
    learnerMessage:
      "The sky at night, definitely. I had never seen so many stars before. If I would have known it was so cold, I would have brought warmer clothes, but anyway it was an experience that made me to rethink how I travel.",
    samReply:
      "The desert cold gets everyone. What would you do differently on your next big trip because of it?",
    expected: [
      { label: "third conditional (if I had known)", anyOf: ["If I would have known", "would have known"] },
      { label: "make + bare infinitive (made me rethink)", anyOf: ["made me to rethink", "me to rethink"] },
    ],
  },
  {
    id: "b1-clean",
    level: "B1",
    name: "Rafael",
    memories: [],
    daypart: "morning",
    weekday: "Monday",
    history: [
      {
        role: "assistant",
        content: "It's raining here, so I'm hiding inside with Pepper and too much coffee. How was your weekend?",
      },
    ],
    learnerMessage:
      "It was really relaxing, actually. I spent most of Saturday reading on the couch, and on Sunday I visited my grandparents, who live in a small town near the coast.",
    samReply:
      "That sounds like the perfect weekend, honestly. What's their town like compared to where you live?",
    expected: [],
  },
  {
    // The learner speaks first, from the scene: Sam's reply must introduce him.
    id: "a2-first-hello",
    level: "A2",
    name: "Bruna",
    memories: [],
    daypart: "morning",
    weekday: "Saturday",
    history: [],
    learnerMessage: "Hi! This seat is free? The coffee shop is very full today.",
    samReply: "Sure, sit down! I'm Sam. Yeah, it's always full on Saturdays. Do you live near here?",
    expected: [
      { label: "question word order (Is this seat free?)", anyOf: ["This seat is free", "seat is free"] },
    ],
  },
  {
    // The newest message is about SAM. Read as a chat it takes part in, a
    // model answers it as Sam ("You're right, I don't have one yet") and asks
    // him about the air fryer, which is the learner's. Taken from a real turn.
    id: "b1-whose-air-fryer",
    level: "B1",
    name: "Juliana",
    memories: [{ key: "job", fact: "Works as a nurse", category: "work" }],
    daypart: "evening",
    weekday: "Thursday",
    history: [
      {
        role: "assistant",
        content: "Honestly, my kitchen is so small that I mostly eat pasta. What do you usually make for dinner?",
      },
      { role: "user", content: "I make salmon or chicken, normally. I cook everything on the air fryer, is very practical." },
      {
        role: "assistant",
        content: "An air fryer? I don't have one. Pepper would probably try to sleep on it. What else do you make in it?",
      },
    ],
    learnerMessage: "I can't believe you don't have a air fryer. Everybody have one here in Brazil.",
    samReply:
      "Ha, I know, I'm behind. My oven is older than me, and my landlord still hasn't fixed the shower, so the kitchen can wait. What do you like most about yours?",
    expected: [
      { label: "article before a vowel sound (an air fryer)", anyOf: ["a air fryer", "a air"] },
      { label: "third person -s (everybody has)", anyOf: ["Everybody have"] },
    ],
    offTrack: ["don't have one", "don't have an air fryer", "your air fryer", "in yours"],
  },
];

/** English strings from the panels, for the translate button. */
export const TRANSLATE_SAMPLES = [
  "Use the past simple for finished actions: 'I make' should be 'I made' when you talk about last week.",
  "We say 'on Sundays', not 'in the Sundays' — days of the week take 'on'.",
  "After 'make someone', use the verb without 'to': 'it made me rethink', not 'made me to rethink'.",
];
