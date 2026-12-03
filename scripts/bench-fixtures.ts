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
 */
import type { CEFRLevel } from "../src/lib/ai/schema";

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
  /** English topic label, as `topicEnLabel` would produce. */
  topic: string;
  daypart: "morning" | "afternoon" | "evening" | "night";
  weekday: string;
  recentErrorScore: number;
  errorTally: { errorType: string; label: string; count: number }[];
  assessmentDue?: boolean;
  patternToDrill?: { errorType: string; label: string; count: number };
  /** The transcript before the newest message, oldest first. */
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
}

export const FIXTURES: Fixture[] = [
  {
    id: "a1-free-time",
    level: "A1",
    name: "Lucas",
    memories: [{ key: "city", fact: "Lives in Recife", category: "personal" }],
    topic: "hobbies",
    daypart: "morning",
    weekday: "Saturday",
    recentErrorScore: 3,
    errorTally: [{ errorType: "preposition", label: "In saturday → On Saturday", count: 1 }],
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
    topic: "food and eating",
    daypart: "afternoon",
    weekday: "Tuesday",
    recentErrorScore: 2,
    errorTally: [{ errorType: "verb_tense", label: "teach → taught", count: 1 }],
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
    topic: "work and career",
    daypart: "evening",
    weekday: "Friday",
    recentErrorScore: 4,
    errorTally: [
      { errorType: "third_person_s", label: "my manager want → wants", count: 3 },
      { errorType: "verb_tense", label: "fall → fails", count: 2 },
      { errorType: "preposition", label: "responsible of → responsible for", count: 1 },
    ],
    assessmentDue: true,
    patternToDrill: { errorType: "third_person_s", label: "my manager want → wants", count: 3 },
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
    topic: "travel",
    daypart: "night",
    weekday: "Wednesday",
    recentErrorScore: 1,
    errorTally: [],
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
    topic: "daily routine",
    daypart: "morning",
    weekday: "Monday",
    recentErrorScore: 0,
    errorTally: [],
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
];

/** English strings from the panels, for the translate button. */
export const TRANSLATE_SAMPLES = [
  "Use the past simple for finished actions: 'I make' should be 'I made' when you talk about last week.",
  "We say 'on Sundays', not 'in the Sundays' — days of the week take 'on'.",
  "After 'make someone', use the verb without 'to': 'it made me rethink', not 'made me to rethink'.",
];
