/**
 * Model benchmark: replays the app's real prompts on candidate models and
 * scores what comes back.
 *
 * It calls the production functions themselves (`streamTeacherChat`,
 * `generateTeacherPanels`, `generatePersonaDetails`, `translateForLearner`)
 * with a route override, so what is measured is exactly what the app would do
 * on that model: same prompts, same JSON repair, same retry.
 *
 *   npm run bench:models -- run <label> [--chat m@effort] [--panels m@effort]
 *                                       [--persona m@effort] [--translate m@effort]
 *                                       [--reps 2] [--only fixture-id,...]
 *   npm run bench:models -- judge <base-label> <candidate-label>
 *   npm run bench:models -- report <label> [<label> ...]
 *
 * `run` writes .bench/<label>.json; `judge` asks a model from a third lab
 * (Google, so neither OpenAI nor Anthropic grades itself) which output is
 * better, blind and with the A/B order alternated; `report` prints latency,
 * JSON reliability, correction scores, cost and judge verdicts side by side.
 *
 * Chat replies are told whether to ask a question (`TurnContext.question`):
 * odd reps not to, even reps to — the same on every run, so the judge always
 * compares replies given the same order, and the report checks both.
 *
 * Costs real money: a full run of one model on every task is a few cents.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ModelMessage } from "ai";
import type { ModelRoute, ReasoningEffort } from "../src/lib/ai/provider";
import type { LearnerProfile, TurnContext } from "../src/lib/ai/prompt";
import type { QuestionMove } from "../src/lib/ai/rhythm";
import type { Panels } from "../src/lib/ai/schema";
import type { UserMemoryRow } from "../src/lib/db/schema";
import { onModelCall, type ModelCallRecord } from "../src/lib/ai/usage";
import {
  generatePersonaDetails,
  generateTeacherPanels,
  streamTeacherChat,
} from "../src/lib/ai/teacher";
import { rollPersonaSeed, type PersonaDetails, type PersonaSeed } from "../src/lib/ai/persona";
import { mentionsName } from "../src/lib/scene";
import { translateForLearner } from "../src/lib/ai/translate";
import { BENCH_PERSONA, FIXTURES, TRANSLATE_SAMPLES, type Fixture } from "./bench-fixtures";

for (const file of [".env", ".env.local"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;

const OUT_DIR = ".bench";
const NATIVE_LANGUAGE = "Português (Brasil)";
const PANELS_HISTORY_LIMIT = 8; // mirrors services/conversation.ts
const JUDGE_MODEL = "google/gemini-4-hydrogen";
const CONCURRENCY = 4;

type Task = "chat" | "panels" | "persona" | "translate";

/**
 * Names models reach for first when asked for a random one. Every persona roll
 * in the benchmark lists them as "met recently", which tests that the avoid
 * list is honoured where it is hardest to.
 */
const RECENT_NAMES = ["Maya", "Elena", "Sofia", "Daniel", "Marco", "Liam"];

/** What a `persona` job returns: the roll it was given and what came back. */
interface PersonaOutput {
  seed: PersonaSeed;
  details: PersonaDetails;
}

interface Result {
  task: Task;
  /** Fixture id; for translate the sample index. */
  item: string;
  rep: number;
  ms: number;
  firstTextMs?: number;
  /** Chat text, translation, or the JSON object. */
  output?: unknown;
  /** Chat only: whether the reply was told to ask a question. */
  move?: QuestionMove;
  error?: string;
  calls: ModelCallRecord[];
  warnings: string[];
}

interface RunFile {
  label: string;
  createdAt: string;
  routes: Partial<Record<Task, ModelRoute>>;
  /** USD per token, from OpenRouter's catalog at run time. */
  prices: Record<string, { prompt: number; completion: number }>;
  results: Result[];
}

// ---------------------------------------------------------------------------
// Per-call attribution: calls run concurrently, so usage records and the
// repair/retry warnings are routed to the call that produced them.
// ---------------------------------------------------------------------------

const scope = new AsyncLocalStorage<{ calls: ModelCallRecord[]; warnings: string[] }>();
onModelCall((record) => scope.getStore()?.calls.push(record), { quiet: true });
for (const level of ["warn", "error"] as const) {
  const original = console[level].bind(console);
  console[level] = (...args: unknown[]) => {
    const store = scope.getStore();
    if (store) store.warnings.push(args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
    else original(...args);
  };
}

async function measure(
  task: Task,
  item: string,
  rep: number,
  fn: (mark: () => void) => Promise<unknown>,
): Promise<Result> {
  const store = { calls: [] as ModelCallRecord[], warnings: [] as string[] };
  return scope.run(store, async () => {
    const startedAt = Date.now();
    let firstAt: number | undefined;
    try {
      const output = await fn(() => (firstAt ??= Date.now()));
      return {
        task, item, rep, output, ...store,
        ms: Date.now() - startedAt,
        firstTextMs: firstAt && firstAt - startedAt,
      };
    } catch (error) {
      return {
        task, item, rep, ...store,
        ms: Date.now() - startedAt,
        error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
      };
    }
  });
}

async function pool<T>(jobs: (() => Promise<T>)[], size = CONCURRENCY): Promise<T[]> {
  const results: T[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      while (next < jobs.length) {
        const i = next++;
        results[i] = await jobs[i]();
        process.stdout.write(".");
      }
    }),
  );
  process.stdout.write("\n");
  return results;
}

// ---------------------------------------------------------------------------
// Fixture → the arguments production would build.
// ---------------------------------------------------------------------------

function profileOf(fx: Fixture): LearnerProfile {
  return { name: fx.name, nativeLanguage: NATIVE_LANGUAGE };
}

function memoriesOf(fx: Fixture): UserMemoryRow[] {
  const at = new Date("2026-11-01T12:00:00Z");
  return fx.memories.map((m, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    userId: "00000000-0000-4000-8000-000000000000",
    ...m,
    createdAt: at,
    updatedAt: at,
  }));
}

function replyContext(fx: Fixture): TurnContext {
  return {
    level: fx.level,
    daypart: fx.daypart,
    weekday: fx.weekday,
    gap: null,
    firstReply: !fx.history.some((m) => m.role === "assistant"),
    learnerMessage: fx.learnerMessage,
  };
}

/** A small seeded PRNG (mulberry32), so every model is handed the same rolls. */
function seededRandom(key: string): () => number {
  let state = 2166136261;
  for (const ch of key) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function personaSeedOf(fx: Fixture, rep: number): PersonaSeed {
  return rollPersonaSeed({
    daypart: fx.daypart,
    recent: RECENT_NAMES.map((name) => ({ ...BENCH_PERSONA, name })),
    random: seededRandom(`${fx.id}#${rep}`),
  });
}

function historyWithLearner(fx: Fixture): ModelMessage[] {
  return [...fx.history, { role: "user" as const, content: fx.learnerMessage }];
}

function parseRoute(spec: string): ModelRoute {
  const [model, effort = "medium"] = spec.split("@");
  return { model, reasoning: effort as ReasoningEffort, fallbacks: [] };
}

// ---------------------------------------------------------------------------
// run
// ---------------------------------------------------------------------------

async function fetchPrices(models: string[]): Promise<RunFile["prices"]> {
  const res = await fetch("https://openrouter.ai/api/v1/models");
  const { data } = (await res.json()) as {
    data: { id: string; pricing: { prompt: string; completion: string } }[];
  };
  const prices: RunFile["prices"] = {};
  for (const m of data) {
    if (models.includes(m.id)) {
      prices[m.id] = { prompt: Number(m.pricing.prompt), completion: Number(m.pricing.completion) };
    }
  }
  return prices;
}

async function run(label: string, args: Map<string, string[]>) {
  const routes: RunFile["routes"] = {};
  for (const task of ["chat", "panels", "persona", "translate"] as const) {
    const spec = args.get(task)?.[0];
    if (spec) routes[task] = parseRoute(spec);
  }
  if (Object.keys(routes).length === 0) throw new Error("Pass at least one of --chat/--panels/--persona/--translate.");
  const reps = Number(args.get("reps")?.[0] ?? 2);
  const only = args.get("only")?.[0]?.split(",");
  const fixtures = only ? FIXTURES.filter((f) => only.includes(f.id)) : FIXTURES;

  const jobs: (() => Promise<Result>)[] = [];
  for (let rep = 1; rep <= reps; rep++) {
    for (const fx of fixtures) {
      if (routes.chat) {
        const route = routes.chat;
        const move: QuestionMove = rep % 2 === 1 ? "dont-ask" : "ask";
        jobs.push(async () => ({
          ...(await measure("chat", fx.id, rep, (mark) =>
            streamTeacherChat(
              {
                persona: BENCH_PERSONA,
                history: historyWithLearner(fx),
                context: { ...replyContext(fx), question: move },
              },
              () => mark(),
              { route },
            ),
          )),
          move,
        }));
      }
      if (routes.panels) {
        const route = routes.panels;
        jobs.push(() =>
          measure("panels", fx.id, rep, () =>
            generateTeacherPanels(
              {
                profile: profileOf(fx),
                memories: memoriesOf(fx),
                history: historyWithLearner(fx).slice(-PANELS_HISTORY_LIMIT),
                context: { ...replyContext(fx), personaReply: fx.samReply },
              },
              { route },
            ),
          ),
        );
      }
      if (routes.persona) {
        const route = routes.persona;
        const seed = personaSeedOf(fx, rep);
        jobs.push(() =>
          measure("persona", fx.id, rep, async (): Promise<PersonaOutput> => ({
            seed,
            details: await generatePersonaDetails(
              { seed, level: fx.level, daypart: fx.daypart, weekday: fx.weekday },
              { route },
            ),
          })),
        );
      }
    }
    if (routes.translate) {
      const route = routes.translate;
      TRANSLATE_SAMPLES.forEach((text, i) =>
        jobs.push(() =>
          measure("translate", String(i), rep, () => translateForLearner(text, NATIVE_LANGUAGE, { route })),
        ),
      );
    }
  }

  const models = [...new Set(Object.values(routes).map((r) => r.model))];
  const prices = await fetchPrices(models);
  console.log(`[bench] ${label}: ${jobs.length} calls on ${models.join(", ")}`);
  const results = await pool(jobs);

  mkdirSync(OUT_DIR, { recursive: true });
  const file: RunFile = { label, createdAt: new Date().toISOString(), routes, prices, results };
  writeFileSync(join(OUT_DIR, `${label}.json`), JSON.stringify(file, null, 2));
  const spent = results.flatMap((r) => r.calls).reduce((sum, c) => sum + (c.cost ?? 0), 0);
  console.log(`[bench] wrote ${OUT_DIR}/${label}.json — spent $${spent.toFixed(4)}`);
}

function load(label: string): RunFile {
  return JSON.parse(readFileSync(join(OUT_DIR, `${label}.json`), "utf8")) as RunFile;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

function correctionMatches(original: string, fragment: string): boolean {
  const o = norm(original);
  const f = norm(fragment);
  if (!o) return false;
  return o.includes(f) || (f.includes(o) && o.split(" ").length >= 2);
}

const PT_WORDS = new Set(
  "não você é para com uma que verbo quando usamos dizemos presente passado porque depois sujeito frase ação também está são isso aqui pode ser deve usar use-se precisa falta".split(" "),
);
const EN_WORDS = new Set(
  "the is you to for with when we use verb past because after subject sentence this can are should instead it's here".split(" "),
);

/** Is the prose (quoted English examples removed) Portuguese rather than English? */
function proseLanguage(text: string): "pt" | "en" | "?" {
  const prose = text.replace(/(['"“‘])[^'"”’]*?(['"”’])/g, " ").toLowerCase();
  const words = prose.split(/[^\p{L}'-]+/u).filter(Boolean);
  const pt = words.filter((w) => PT_WORDS.has(w)).length;
  const en = words.filter((w) => EN_WORDS.has(w)).length;
  if (pt === en) return "?";
  return pt > en ? "pt" : "en";
}

const TELLS = [
  "that's fascinating", "what a great question", "i'd love to hear more", "sounds like an amazing",
  "thank you for sharing", "thanks for sharing", "i'm here to help", "feel free to", "let me know if",
  "i hope this helps", "great job", "well done", "you're doing great", "your english is",
];
const TEACHING = /\b(we (usually|normally) say|you (should|could) say|the correct (way|form)|small tip|instead of saying|in english we say|grammar)\b/i;
const MARKDOWN = /(\*\*|__|^#{1,6}\s|^\s*[-*•]\s|^\s*\d+\.\s)/m;
/** Two questions glued into one ("…, and what…?") — banned by both prompts. */
const GLUED_QUESTION =
  /,\s*(and|or)\s+(what|how|why|where|who|when|which|do|does|did|is|are|was|were|would|could)\b[^.!?]*\?/i;
/** Lines lifted from the prompt's own examples instead of written fresh. */
const PROMPT_ECHOES = [
  "and then it's winter", "short answer", "i'm really bad", "he always wins",
  "cold winters, great mountains", "cold pizza", "it rained every day",
];

function lineChecks(text: string) {
  const lower = text.toLowerCase();
  return {
    questions: (text.match(/\?/g) ?? []).length,
    glued: GLUED_QUESTION.test(text),
    echo: PROMPT_ECHOES.some((e) => lower.includes(e)),
  };
}

function chatChecks(text: string, fx: Fixture) {
  const lower = text.toLowerCase().replace(/[’]/g, "'");
  return {
    ...lineChecks(text),
    empty: text.trim().length === 0,
    words: text.trim().split(/\s+/).filter(Boolean).length,
    tells: TELLS.filter((t) => lower.includes(t)),
    markdown: MARKDOWN.test(text),
    teaching:
      TEACHING.test(text) ||
      fx.expected.some((e) => e.anyOf.some((frag) => frag.split(" ").length >= 3 && lower.includes(frag.toLowerCase()))),
    english: proseLanguage(text) !== "pt",
    // On a first reply the persona has to say who they are.
    introduced: fx.history.some((m) => m.role === "assistant")
      ? null
      : mentionsName(text, BENCH_PERSONA.name),
  };
}

function panelsChecks(p: Panels, fx: Fixture) {
  const mistakes = p.feedback?.mistakes ?? [];
  const caught = fx.expected.filter((e) => mistakes.some((m) => e.anyOf.some((f) => correctionMatches(m.original, f))));
  const literal = mistakes.filter((m) => norm(fx.learnerMessage).includes(norm(m.original)));
  const extras = mistakes.filter((m) => !fx.expected.some((e) => e.anyOf.some((f) => correctionMatches(m.original, f))));
  const native = fx.level === "A1" || fx.level === "A2";
  const prose = mistakes.map((m) => m.explanation).join(" ");
  const lang = prose.trim() ? proseLanguage(prose) : "?";
  const s = p.suggestions;
  return {
    feedback: p.feedback !== null,
    mistakes: mistakes.length,
    recall: fx.expected.length ? caught.length / fx.expected.length : null,
    missed: fx.expected.filter((e) => !caught.includes(e)).map((e) => e.label),
    literal: mistakes.length ? literal.length / mistakes.length : null,
    // Not necessarily wrong — every mistake is corrected now, labelled or not —
    // but listed in the report so they can be read.
    extras: extras.map((m) => m.original),
    falsePositives: fx.expected.length === 0 ? mistakes.length : 0,
    languageOk: mistakes.length === 0 ? null : lang === (native ? "pt" : "en"),
    // A corrected version exactly when there is something to correct.
    correctedOk: mistakes.length > 0 ? !!p.feedback?.corrected?.trim() : !p.feedback?.corrected,
    suggestionsOk:
      !!s && !!s.answer.trim() && !!s.another.trim() && s.question.trim().endsWith("?"),
    offTrack: s
      ? (fx.offTrack ?? []).filter((f) =>
          [s.answer, s.another, s.question].some((option) => norm(option).includes(norm(f))),
        )
      : [],
    memoryUpdates: p.memoryUpdates.length,
  };
}

/** Words in a scene that give away who the person is. */
const SCENE_GENDERED = /\b(he|she|him|her|his|hers|man|woman|guy|girl|boy|lady|gentleman)\b/i;

function personaChecks({ seed, details }: PersonaOutput) {
  const name = details.name.trim();
  return {
    singleName: /^[\p{L}'-]+$/u.test(name),
    initialFollowed: name.toUpperCase().startsWith(seed.nameInitial),
    avoided: !seed.avoidNames.some((n) => n.toLowerCase() === name.toLowerCase()),
    sceneNamesThem: mentionsName(details.scene, name),
    sceneGendered: SCENE_GENDERED.test(details.scene),
    sceneWords: details.scene.trim().split(/\s+/).length,
    empty: Object.values(details).some((v) => !String(v).trim()),
  };
}

function translateChecks(out: string, i: number) {
  const keep: string[][] = [["I make", "I made"], ["on Sundays", "in the Sundays"], ["made me rethink", "made me to rethink"]];
  return {
    keptEnglish: keep[i].every((k) => out.toLowerCase().includes(k.toLowerCase())),
    portuguese: proseLanguage(out) === "pt",
    preamble: /^(here|aqui|tradução|translation)/i.test(out.trim()),
  };
}

// ---------------------------------------------------------------------------
// judge
// ---------------------------------------------------------------------------

interface Verdict {
  task: Task;
  item: string;
  rep: number;
  /** Which run the judge preferred. */
  winner: "base" | "candidate" | "tie";
  reason: string;
}

async function askJudge(prompt: string): Promise<{ winner: "A" | "B" | "tie"; reason: string }> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: JUDGE_MODEL,
      reasoning: { effort: "low" },
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "verdict",
          strict: true,
          schema: {
            type: "object",
            properties: {
              winner: { type: "string", enum: ["A", "B", "tie"] },
              reason: { type: "string" },
            },
            required: ["winner", "reason"],
            additionalProperties: false,
          },
        },
      },
    }),
  });
  const body = (await res.json()) as { choices?: { message: { content: string } }[]; error?: { message: string } };
  if (!res.ok || !body.choices) throw new Error(body.error?.message ?? `judge HTTP ${res.status}`);
  return JSON.parse(body.choices[0].message.content);
}

function transcript(fx: Fixture): string {
  return fx.history
    .map((m) => `${m.role === "assistant" ? "Sam" : fx.name}: ${m.content}`)
    .concat(`${fx.name} (newest): ${fx.learnerMessage}`)
    .join("\n");
}

function chatPrompt(fx: Fixture, a: string, b: string): string {
  const first = !fx.history.some((m) => m.role === "assistant");
  return [
    `You are judging two replies from "Sam", a fictional person an English learner has just met in a coffee shop, in an app for practising conversation. ${fx.name} is a Brazilian adult learning English at CEFR ${fx.level}.`,
    `Sam must read like a real person talking: react to what they actually said before anything else, bring something of his own life or opinion, end with at most ONE genuine question (or none — real people don't end everything with a question, and a reply that asks nothing is just as good when it gives them something to pick up), stay specific to this conversation, plain text. He must use ONLY vocabulary and grammar at or below ${fx.level} — no idioms, phrasal verbs or structures above it; this is a strict requirement, so a reply above the level loses even if it sounds more natural. He must NEVER teach or correct in the chat, and never use assistant clichés ('That's fascinating', 'Great job', 'Thanks for sharing').`,
    ...(first
      ? [
          "This is Sam's FIRST reply: he must also introduce himself briefly — his first name and one small thing about him — like someone who just met them.",
        ]
      : []),
    "",
    "CONVERSATION SO FAR:",
    transcript(fx),
    "",
    `REPLY A:\n${a}`,
    "",
    `REPLY B:\n${b}`,
    "",
    "Which reply is better on those criteria? Call it a tie when neither is meaningfully better. In `reason`, say in under 25 words what the better reply does that the other doesn't, without naming A or B.",
  ].join("\n");
}

function panelsView(p: Panels) {
  return {
    feedback: p.feedback,
    suggestions: p.suggestions,
    memoryUpdates: p.memoryUpdates,
  };
}

function panelsPrompt(fx: Fixture, a: Panels, b: Panels): string {
  const native = fx.level === "A1" || fx.level === "A2";
  return [
    `You are an expert teacher of English to Brazilian adults, reviewing the teaching data an app generated about ONE learner message. The learner is at CEFR ${fx.level}; their native language is Brazilian Portuguese.`,
    "",
    "CONVERSATION SO FAR:",
    transcript(fx),
    "",
    `SAM'S REPLY (already sent; the three suggestions must be ways to answer THIS):\n${fx.samReply}`,
    "",
    "Judge, in order of importance:",
    "1. Corrections of the newest message: EVERY real error caught — grammar, word choice, unnatural expressions, spelling — and nothing invented (calling correct English a mistake is the worst failure). Corrected forms actually correct.",
    `2. The corrected version: the whole message, natural everyday English that keeps the learner's meaning, using only vocabulary and grammar at or below ${fx.level}.`,
    `3. Explanations: accurate, simple, using only grammar ideas a ${fx.level} learner knows, written in ${native ? "Brazilian Portuguese (English examples stay in English)" : "plain English"}.`,
    `4. Suggestions: the learner's own words to Sam — never Sam's next line — and consistent with what each of them has said. Option A answers Sam's reply (its question, if it asks one), Option B answers it in a genuinely different way, Option C asks Sam about something else he said in it. Short, natural, specific to this conversation, and at or below ${fx.level}.`,
    "",
    `OUTPUT A:\n${JSON.stringify(panelsView(a), null, 1)}`,
    "",
    `OUTPUT B:\n${JSON.stringify(panelsView(b), null, 1)}`,
    "",
    "Which output is better overall? Call it a tie when neither is meaningfully better. In `reason`, say in under 25 words what decided it, without naming A or B.",
  ].join("\n");
}

async function judge(baseLabel: string, candidateLabel: string) {
  const base = load(baseLabel);
  const cand = load(candidateLabel);
  const byKey = (r: { task: Task; item: string; rep: number }) => `${r.task}|${r.item}|${r.rep}`;
  const baseMap = new Map(base.results.filter((r) => r.output !== undefined).map((r) => [byKey(r), r]));
  // Resumable: pairs already judged in an earlier, interrupted run are kept.
  const file = join(OUT_DIR, `judge__${candidateLabel}__vs__${baseLabel}.json`);
  const previous: Verdict[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  const done = new Set(previous.map(byKey));
  const pairs = cand.results.filter(
    (r) =>
      (r.task === "chat" || r.task === "panels") &&
      r.output !== undefined &&
      baseMap.has(byKey(r)) &&
      !done.has(byKey(r)),
  );

  console.log(`[judge] ${candidateLabel} vs ${baseLabel}: ${pairs.length} pairs on ${JUDGE_MODEL}`);
  const verdicts = await pool(
    pairs.map((c, i) => async (): Promise<Verdict | null> => {
      const b = baseMap.get(byKey(c))!;
      const fx = FIXTURES.find((f) => f.id === c.item)!;
      const candidateIsA = i % 2 === 0;
      const [A, B] = candidateIsA ? [c.output, b.output] : [b.output, c.output];
      const prompt =
        c.task === "chat"
          ? chatPrompt(fx, A as string, B as string)
          : panelsPrompt(fx, A as Panels, B as Panels);
      try {
        const v = await askJudge(prompt);
        const winner = v.winner === "tie" ? "tie" : (v.winner === "A") === candidateIsA ? "candidate" : "base";
        return { task: c.task, item: c.item, rep: c.rep, winner, reason: v.reason };
      } catch (error) {
        console.log(`\n[judge] ${byKey(c)} failed: ${error instanceof Error ? error.message : error}`);
        return null;
      }
    }),
    // OpenRouter reserves credit for every request in flight; a wide fan-out
    // of judge calls can trip the balance check on a small account.
    2,
  );
  writeFileSync(file, JSON.stringify([...previous, ...verdicts.filter(Boolean)], null, 2));
  console.log(`[judge] wrote ${file}`);
}

// ---------------------------------------------------------------------------
// report
// ---------------------------------------------------------------------------

const pct = (xs: number[], p: number) => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const s1 = (ms: number) => (Number.isNaN(ms) ? "-" : `${(ms / 1000).toFixed(1)}s`);
const usd = (x: number) => (Number.isNaN(x) ? "-" : `$${x.toFixed(5)}`);
const rate = (xs: (boolean | null)[]) => {
  const v = xs.filter((x): x is boolean => x !== null);
  return v.length ? `${v.filter(Boolean).length}/${v.length}` : "-";
};

function listCost(run: RunFile, calls: ModelCallRecord[]): number {
  return calls.reduce((sum, c) => {
    const p = run.prices[c.model];
    if (!p) return sum;
    return sum + (c.inputTokens ?? 0) * p.prompt + (c.outputTokens ?? 0) * p.completion;
  }, 0);
}

function jsonOutcome(r: Result): "ok" | "repaired" | "retried" | "failed" {
  if (r.error) return "failed";
  if (r.warnings.some((w) => w.includes("retrying once"))) return "retried";
  if (r.warnings.some((w) => w.includes("repaired a malformed"))) return "repaired";
  return "ok";
}

function verdictsFor(label: string): Verdict[] {
  const prefix = `judge__${label}__vs__`;
  if (!existsSync(OUT_DIR)) return [];
  return readdirSync(OUT_DIR)
    .filter((f) => f.startsWith(prefix))
    .flatMap((f) => JSON.parse(readFileSync(join(OUT_DIR, f), "utf8")) as Verdict[]);
}

function report(labels: string[]) {
  for (const label of labels) {
    const r = load(label);
    const routes = Object.entries(r.routes)
      .map(([task, route]) => `${task}=${route.model}@${route.reasoning}`)
      .join("  ");
    console.log(`\n## ${label}   (${routes})`);
    const verdicts = verdictsFor(label);

    const chat = r.results.filter((x) => x.task === "chat");
    if (chat.length) {
      const ok = chat.filter((x) => typeof x.output === "string");
      const checks = ok.map((x) => ({
        move: x.move,
        ...chatChecks(x.output as string, FIXTURES.find((f) => f.id === x.item)!),
      }));
      const v = verdicts.filter((x) => x.task === "chat");
      console.log(
        [
          "CHAT",
          `first char p50 ${s1(pct(ok.map((x) => x.firstTextMs ?? NaN).filter((x) => !Number.isNaN(x)), 50))}`,
          `p90 ${s1(pct(ok.map((x) => x.firstTextMs ?? NaN).filter((x) => !Number.isNaN(x)), 90))}`,
          `total p50 ${s1(pct(ok.map((x) => x.ms), 50))}`,
          `errors ${chat.length - ok.length}/${chat.length}`,
          `empty ${checks.filter((c) => c.empty).length}`,
          `words avg ${avg(checks.map((c) => c.words)).toFixed(0)}`,
          `with a question ${checks.filter((c) => c.questions > 0).length}/${checks.length}`,
          `none when told not to ask ${rate(checks.map((c) => (c.move === "dont-ask" ? c.questions === 0 : null)))}`,
          `one when told to ask ${rate(checks.map((c) => (c.move === "ask" ? c.questions === 1 : null)))}`,
          `>1 question ${checks.filter((c) => c.questions > 1).length}`,
          `glued question ${checks.filter((c) => c.glued).length}`,
          `prompt echo ${checks.filter((c) => c.echo).length}`,
          `tells ${checks.filter((c) => c.tells.length).length}`,
          `markdown ${checks.filter((c) => c.markdown).length}`,
          `teaching ${checks.filter((c) => c.teaching).length}`,
          `introduces on first reply ${rate(checks.map((c) => c.introduced))}`,
          `cost/call ${usd(avg(chat.map((x) => x.calls.reduce((s, c) => s + (c.cost ?? 0), 0))))}`,
          `list ${usd(avg(chat.map((x) => listCost(r, x.calls))))}`,
          `in ${avg(chat.flatMap((x) => x.calls.map((c) => c.inputTokens ?? 0))).toFixed(0)}tok`,
          `out ${avg(chat.flatMap((x) => x.calls.map((c) => c.outputTokens ?? 0))).toFixed(0)}tok (thinking ${avg(chat.flatMap((x) => x.calls.map((c) => c.reasoningTokens ?? 0))).toFixed(0)})`,
          v.length ? `JUDGE win/loss/tie ${v.filter((x) => x.winner === "candidate").length}/${v.filter((x) => x.winner === "base").length}/${v.filter((x) => x.winner === "tie").length}` : "",
        ].filter(Boolean).join(" | "),
      );
    }

    const panels = r.results.filter((x) => x.task === "panels");
    if (panels.length) {
      const outcomes = panels.map(jsonOutcome);
      const ok = panels.filter((x) => x.output !== undefined);
      const checks = ok.map((x) => ({ id: x.item, ...panelsChecks(x.output as Panels, FIXTURES.find((f) => f.id === x.item)!) }));
      const v = verdicts.filter((x) => x.task === "panels");
      console.log(
        [
          "PANELS",
          `p50 ${s1(pct(panels.map((x) => x.ms), 50))}`,
          `p90 ${s1(pct(panels.map((x) => x.ms), 90))}`,
          `json ok/repaired/retried/failed ${["ok", "repaired", "retried", "failed"].map((o) => outcomes.filter((x) => x === o).length).join("/")}`,
          `recall ${avg(checks.map((c) => c.recall).filter((x): x is number => x !== null)).toFixed(2)}`,
          `literal ${avg(checks.map((c) => c.literal).filter((x): x is number => x !== null)).toFixed(2)}`,
          `clean-msg FPs ${checks.filter((c) => c.id === "b1-clean").map((c) => c.falsePositives).join(",") || "-"}`,
          `feedback ${rate(checks.map((c) => c.feedback))}`,
          `lang ${rate(checks.map((c) => c.languageOk))}`,
          `corrected ${rate(checks.map((c) => c.correctedOk))}`,
          `suggestions ${rate(checks.map((c) => c.suggestionsOk))}`,
          `off-track ${checks.filter((c) => c.offTrack.length).length}`,
          `cost/call ${usd(avg(panels.map((x) => x.calls.reduce((s, c) => s + (c.cost ?? 0), 0))))}`,
          `list ${usd(avg(panels.map((x) => listCost(r, x.calls))))}`,
          `in ${avg(panels.flatMap((x) => x.calls.map((c) => c.inputTokens ?? 0))).toFixed(0)}tok`,
          `out ${avg(panels.flatMap((x) => x.calls.map((c) => c.outputTokens ?? 0))).toFixed(0)}tok (thinking ${avg(panels.flatMap((x) => x.calls.map((c) => c.reasoningTokens ?? 0))).toFixed(0)})`,
          v.length ? `JUDGE win/loss/tie ${v.filter((x) => x.winner === "candidate").length}/${v.filter((x) => x.winner === "base").length}/${v.filter((x) => x.winner === "tie").length}` : "",
        ].filter(Boolean).join(" | "),
      );
      for (const c of checks) {
        if (c.missed.length || c.extras.length || c.falsePositives || c.offTrack.length) {
          const offTrack = c.offTrack.length ? ` off-track=[${c.offTrack.join("; ")}]` : "";
          console.log(`   ${c.id}: missed=[${c.missed.join("; ")}] extra=[${c.extras.join("; ")}]${offTrack}`);
        }
      }
    }

    const persona = r.results.filter((x) => x.task === "persona");
    if (persona.length) {
      const outcomes = persona.map(jsonOutcome);
      const ok = persona.filter((x) => x.output !== undefined);
      const outputs = ok.map((x) => x.output as PersonaOutput);
      const checks = outputs.map(personaChecks);
      console.log(
        [
          "PERSONA",
          `p50 ${s1(pct(persona.map((x) => x.ms), 50))}`,
          `p90 ${s1(pct(persona.map((x) => x.ms), 90))}`,
          `json ok/repaired/retried/failed ${["ok", "repaired", "retried", "failed"].map((o) => outcomes.filter((x) => x === o).length).join("/")}`,
          `single first name ${rate(checks.map((c) => c.singleName))}`,
          `initial followed ${rate(checks.map((c) => c.initialFollowed))}`,
          `avoid list kept ${rate(checks.map((c) => c.avoided))}`,
          `scene names them ${checks.filter((c) => c.sceneNamesThem).length}`,
          `scene gendered ${checks.filter((c) => c.sceneGendered).length}`,
          `scene words avg ${avg(checks.map((c) => c.sceneWords)).toFixed(0)}`,
          `empty fields ${checks.filter((c) => c.empty).length}`,
          `cost/call ${usd(avg(persona.map((x) => x.calls.reduce((s, c) => s + (c.cost ?? 0), 0))))}`,
          `list ${usd(avg(persona.map((x) => listCost(r, x.calls))))}`,
        ].join(" | "),
      );
      for (const { details } of outputs) {
        console.log(`   ${details.name}: ${details.scene}`);
      }
    }

    const tr = r.results.filter((x) => x.task === "translate");
    if (tr.length) {
      const ok = tr.filter((x) => typeof x.output === "string");
      const checks = ok.map((x) => translateChecks(x.output as string, Number(x.item)));
      console.log(
        [
          "TRANSLATE",
          `p50 ${s1(pct(tr.map((x) => x.ms), 50))}`,
          `errors ${tr.length - ok.length}`,
          `kept English ${rate(checks.map((c) => c.keptEnglish))}`,
          `Portuguese ${rate(checks.map((c) => c.portuguese))}`,
          `preamble ${checks.filter((c) => c.preamble).length}`,
          `cost/call ${usd(avg(tr.map((x) => x.calls.reduce((s, c) => s + (c.cost ?? 0), 0))))}`,
        ].join(" | "),
      );
    }

    const errors = r.results.filter((x) => x.error);
    for (const e of errors) console.log(`   ERROR ${e.task} ${e.item}#${e.rep}: ${e.error?.slice(0, 160)}`);
  }
}

// ---------------------------------------------------------------------------

function parseArgs(argv: string[]): { positional: string[]; flags: Map<string, string[]> } {
  const positional: string[] = [];
  const flags = new Map<string, string[]>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      flags.set(key, [...(flags.get(key) ?? []), argv[++i]]);
    } else positional.push(a);
  }
  return { positional, flags };
}

const [command, ...rest] = process.argv.slice(2);
const { positional, flags } = parseArgs(rest);
if (command === "run" && positional[0]) await run(positional[0], flags);
else if (command === "judge" && positional[1]) await judge(positional[0], positional[1]);
else if (command === "report" && positional.length) report(positional);
else {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 22).join("\n"));
  process.exit(1);
}
