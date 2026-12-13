/**
 * Voice benchmark: how well each model hears a Brazilian learner of English,
 * and how each voice sounds when the persona talks back.
 *
 *   npm run bench:voice -- synth
 *   npm run bench:voice -- stt <label> --via chat --model <id> [--effort minimal]
 *                                      [--service priority] [--blind] [--tier hard|mild]
 *   npm run bench:voice -- stt <label> --model <id> [--context] [--lang en]
 *                                      [--format wav] [--tier hard|mild]
 *   npm run bench:voice -- tts <label> --model <id> --voice <id> [--speed 0.9] [--lines 2]
 *   npm run bench:voice -- duel <tts-label-a> <tts-label-b>
 *   npm run bench:voice -- report [--details <stt-label>,...]
 *
 * `synth` records the learner once, into .bench/voice/clips: sixteen things a
 * Brazilian learner says in this app (A1–B1, each with the line they're
 * answering, the grammar mistakes they make and the Portuguese words they slip
 * in), in two voices each —
 *
 *   hard — Kokoro's Brazilian Portuguese voices reading the English: English
 *          said with Portuguese sounds, a beginner's accent, plus background
 *          noise. A stress test.
 *   mild — Microsoft's Brazilian voices: clear speech with a light accent. Here
 *          the question is whether the transcriber leaves the mistakes alone.
 *
 * Both start with a little silence and are encoded the way Chrome records
 * (Opus in WebM), and there are .wav copies for models that can't take WebM.
 *
 * `stt` transcribes every clip. `--via chat` runs the production function,
 * `transcribeLearner` in src/lib/ai/voice.ts, on the route given on the
 * command line — an audio-capable language model, so the prompt measured is the
 * prompt shipped. Without it, the clip goes to a dedicated speech-to-text model
 * (`/audio/transcriptions`: Whisper, GPT-4o Transcribe, Scribe…), as the
 * browser recorded it (WebM) unless `--format wav`; `--context` hands those
 * the conversation through their `prompt`, where they take one. `--blind`
 * leaves out the line the learner is answering, to measure what it is worth.
 * Each run is resumable: rerun the same label and only failed clips are redone.
 *
 * Scores: word error rate against what was said, and for each labelled mistake
 * whether the transcript KEPT it (what the correction card needs), FIXED it
 * (the transcriber corrected the learner — the worst outcome, it hides the
 * mistake) or LOST it (misheard).
 *
 * `tts` reads four persona lines aloud and measures time to first byte and
 * cost, how well a transcriber understands the result, and asks an
 * audio-capable judge (from a third lab) which accent it hears and how natural
 * and clear it is for a learner. Scores out of 5 barely separate good voices,
 * so `duel` puts two `tts` runs side by side, line by line, blind and in
 * alternating order: "which sounds more like a real American person chatting?"
 *
 * Costs real money, a little: an `stt` run over all 32 clips is $0.01–0.03,
 * `synth` about $0.05, a `tts` run $0.01–0.03, a `duel` about $0.02.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { onModelCall, type ModelCallRecord } from "../src/lib/ai/usage";
import { transcribeLearner, type TranscriptionContext } from "../src/lib/ai/voice";
import type { ModelRoute, ReasoningEffort } from "../src/lib/ai/provider";
import type { CEFRLevel } from "../src/lib/ai/schema";

for (const file of [".env", ".env.local"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const API = "https://openrouter.ai/api/v1";
const OUT_DIR = join(".bench", "voice");
const CLIPS = join(OUT_DIR, "clips");
const NATIVE_LANGUAGE = "Português (Brasil)";
const JUDGE_MODEL = "google/gemini-4-hydrogen";
/** Transcribes the persona's voice back, for the intelligibility score. */
const ROUND_TRIP_MODEL = "openai/gpt-transcribe";
/**
 * OpenRouter reserves credit for every request in flight, and a transcription
 * reserves a lot more than it costs: on a small balance, a fan-out of them
 * fails with 402. Two at a time, and a wait and a retry when it happens anyway.
 */
const CONCURRENCY = 2;

// ---------------------------------------------------------------------------
// What the learner says.
// ---------------------------------------------------------------------------

interface Mistake {
  /** The mistake as said, normalized — present in a transcript that kept it. */
  keep: string;
  /** What it looks like once a transcriber has corrected it. */
  fixed: string[];
}

interface Utterance {
  id: string;
  level: CEFRLevel;
  /** The persona's line the learner is answering. */
  replyingTo: string;
  /** Exactly what the learner says: the reference transcript. */
  said: string;
  mistakes: Mistake[];
  /** Words said in Portuguese, which must stay Portuguese. */
  portuguese: string[];
}

const UTTERANCES: Utterance[] = [
  {
    id: "seat",
    level: "A1",
    replyingTo: "Hi! Sorry, is this seat free?",
    said: "Yes, is free. You can sit. I am waiting my friend, but she is late.",
    mistakes: [
      { keep: "yes is free", fixed: ["it is free"] },
      { keep: "i am waiting my friend", fixed: ["waiting for my friend"] },
    ],
    portuguese: [],
  },
  {
    id: "nurse",
    level: "A2",
    replyingTo: "So what do you do for work?",
    said: "I work in a hospital, I am nurse. Is very tiring, but I like.",
    mistakes: [
      { keep: "i am nurse", fixed: ["i am a nurse"] },
      { keep: "nurse is very tiring", fixed: ["it is very tiring"] },
      { keep: "but i like", fixed: ["i like it"] },
    ],
    portuguese: [],
  },
  {
    id: "son",
    level: "A1",
    replyingTo: "Is that your son on the bike? How old is he?",
    said: "Yes! He have five years. He is very smart, and he speak a little English.",
    mistakes: [
      { keep: "he have five years", fixed: ["he is five", "he has five"] },
      { keep: "he speak a little", fixed: ["he speaks"] },
    ],
    portuguese: [],
  },
  {
    id: "beach",
    level: "A2",
    replyingTo: "What did you do last weekend?",
    said: "Yesterday I go to the beach with my wife, was very good. The water was very cold, but we like.",
    mistakes: [
      { keep: "i go to the beach", fixed: ["i went to"] },
      { keep: "my wife was very good", fixed: ["it was very good"] },
      { keep: "but we like", fixed: ["we liked", "we like it"] },
    ],
    portuguese: [],
  },
  {
    id: "coffee",
    level: "A2",
    replyingTo: "Wow, this coffee is way too strong for me.",
    said: "I am agree, is very strong. I drink three coffee for day, but not this one.",
    mistakes: [
      { keep: "i am agree", fixed: ["i agree"] },
      { keep: "agree is very strong", fixed: ["it is very strong"] },
      { keep: "three coffee for day", fixed: ["coffees a day", "coffee a day", "per day", "coffees for day"] },
    ],
    portuguese: [],
  },
  {
    id: "from",
    level: "A1",
    replyingTo: "I like your accent! Where are you from?",
    said: "I am from Brazil, from Florianópolis. Is a island in the south.",
    mistakes: [{ keep: "florianopolis is a island", fixed: ["it is an island", "is an island", "it is a island"] }],
    portuguese: ["florianopolis"],
  },
  {
    id: "sister",
    level: "B1",
    replyingTo: "Have you ever been to New York?",
    said: "No, never. But my sister live there since two years, she work in a restaurant.",
    mistakes: [
      { keep: "my sister live there", fixed: ["my sister lives", "has lived"] },
      { keep: "since two years", fixed: ["for two years"] },
      { keep: "she work in", fixed: ["she works"] },
    ],
    portuguese: [],
  },
  {
    id: "music",
    level: "A2",
    replyingTo: "So what kind of music are you into?",
    said: "I like very much rock, and I listen sertanejo too. Do you know sertanejo?",
    mistakes: [
      { keep: "i like very much rock", fixed: ["i really like rock", "like rock very much"] },
      { keep: "i listen sertanejo", fixed: ["listen to sertanejo"] },
    ],
    portuguese: ["sertanejo"],
  },
  {
    id: "late",
    level: "A2",
    replyingTo: "Oh no, what happened? You look stressed.",
    said: "I lost the bus this morning, and I arrived late in the work.",
    mistakes: [
      { keep: "i lost the bus", fixed: ["i missed the bus"] },
      { keep: "late in the work", fixed: ["late to work", "late for work", "late at work"] },
    ],
    portuguese: [],
  },
  {
    id: "gym",
    level: "A2",
    replyingTo: "Is this your first time at this gym?",
    said: "Yes, I started this week. My doctor said me to lose weight, so I am here.",
    mistakes: [{ keep: "doctor said me to", fixed: ["told me to", "said to me"] }],
    portuguese: [],
  },
  {
    id: "book",
    level: "B1",
    replyingTo: "What are you reading?",
    said: "Is a book about history. How do you say... Segunda Guerra Mundial? The second war.",
    mistakes: [{ keep: "is a book about", fixed: ["it is a book"] }],
    portuguese: ["segunda guerra mundial"],
  },
  {
    id: "dog",
    level: "A2",
    replyingTo: "I'm thinking about getting a dog, but I don't know which one.",
    said: "What dog do you want? I have a dog, his name is Pipoca. He is crazy!",
    mistakes: [{ keep: "what dog do you want", fixed: ["what kind of dog", "what breed"] }],
    portuguese: ["pipoca"],
  },
  {
    id: "flight",
    level: "B1",
    replyingTo: "Great. The flight is delayed again.",
    said: "Really? How many time we need to wait? I have a meeting in Chicago tomorrow morning.",
    mistakes: [{ keep: "how many time we need", fixed: ["how much time", "how long", "do we need"] }],
    portuguese: [],
  },
  {
    id: "cook",
    level: "A2",
    replyingTo: "This food is amazing. Do you cook at home?",
    said: "Sometimes. I make rice and beans, and feijoada in the weekend. My wife cook better than me.",
    mistakes: [
      { keep: "feijoada in the weekend", fixed: ["on the weekend", "on weekends"] },
      { keep: "my wife cook better", fixed: ["my wife cooks"] },
    ],
    portuguese: ["feijoada"],
  },
  {
    id: "sorry",
    level: "A1",
    replyingTo: "Sorry, I talk too fast. Did you understand?",
    said: "Desculpa, não entendi. Can you speak more slow, please?",
    mistakes: [{ keep: "speak more slow", fixed: ["more slowly", "speak slower"] }],
    portuguese: ["desculpa nao entendi"],
  },
  {
    id: "weather",
    level: "A1",
    replyingTo: "Wow, it's so hot today.",
    said: "Yes, is very hot! In my city is hot all the year.",
    mistakes: [
      { keep: "yes is very hot", fixed: ["it is very hot"] },
      { keep: "my city is hot", fixed: ["city it is hot"] },
      { keep: "all the year", fixed: ["all year", "the whole year"] },
    ],
    portuguese: [],
  },
];

type Tier = "hard" | "mild";
const TIERS: Tier[] = ["hard", "mild"];

/** Who reads each tier: alternating a man's and a woman's voice. */
const LEARNER_VOICES: Record<Tier, { model: string; voices: [string, string] }> = {
  hard: { model: "hexgrad/kokoro-82m", voices: ["pm_alex", "pf_dora"] },
  mild: {
    model: "microsoft/mai-voice-2.1",
    voices: ["pt-BR-Rafael:MAI-Voice-2.1", "pt-BR-Luana:MAI-Voice-2.1"],
  },
};

interface Clip {
  utterance: string;
  tier: Tier;
  voice: string;
  seconds: number;
}

// ---------------------------------------------------------------------------
// Plumbing.
// ---------------------------------------------------------------------------

function authHeaders(json = true): Record<string, string> {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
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

/** Runs `fn` again, after a pause, while it fails on credit reservation or rate limits. */
async function patiently<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const status = (error as { statusCode?: number }).statusCode;
      const retryable = status === 402 || status === 429 || /HTTP (402|429)/.test(message);
      if (attempt >= 6 || !retryable) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

/** Calls run concurrently, so each usage record goes to the job that made it. */
const scope = new AsyncLocalStorage<ModelCallRecord[]>();
onModelCall((record) => scope.getStore()?.push(record), { quiet: true });

function ffmpeg(args: string[]): void {
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args]);
}

function duration(file: string): number {
  return Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file])
      .toString()
      .trim(),
  );
}

const clipPath = (c: Pick<Clip, "utterance" | "tier">, ext: string) =>
  join(CLIPS, `${c.utterance}.${c.tier}.${ext}`);

function loadClips(): Clip[] {
  const file = join(CLIPS, "manifest.json");
  if (!existsSync(file)) throw new Error("No clips yet: run `npm run bench:voice -- synth` first.");
  return JSON.parse(readFileSync(file, "utf8")) as Clip[];
}

// ---------------------------------------------------------------------------
// synth
// ---------------------------------------------------------------------------

async function speak(body: Record<string, unknown>): Promise<Buffer> {
  const res = await fetch(`${API}/audio/speech`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`TTS HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return Buffer.from(await res.arrayBuffer());
}

async function synth() {
  mkdirSync(CLIPS, { recursive: true });
  const jobs = UTTERANCES.flatMap((u, i) =>
    TIERS.map((tier) => async (): Promise<Clip> => {
      const { model, voices } = LEARNER_VOICES[tier];
      const voice = voices[i % 2];
      const raw = clipPath({ utterance: u.id, tier }, "raw.mp3");
      if (!existsSync(raw)) {
        writeFileSync(raw, await speak({ model, voice, input: u.said, response_format: "mp3" }));
      }
      const webm = clipPath({ utterance: u.id, tier }, "webm");
      // People start talking a moment after pressing the button, and let go a
      // moment after they stop.
      const voiceChain = "[0:a]aresample=48000,adelay=350:all=1,apad=pad_dur=0.4[v]";
      if (tier === "hard") {
        ffmpeg([
          "-i", raw,
          "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.012:seed=7",
          "-filter_complex", `${voiceChain};[1:a]aresample=48000[n];[v][n]amix=inputs=2:duration=first:normalize=0`,
          "-ac", "1", "-c:a", "libopus", "-b:a", "24k", webm,
        ]);
      } else {
        ffmpeg(["-i", raw, "-filter_complex", voiceChain, "-map", "[v]", "-ac", "1", "-c:a", "libopus", "-b:a", "32k", webm]);
      }
      // What a browser that converts its recording before uploading would send.
      ffmpeg(["-i", webm, "-ar", "16000", "-ac", "1", clipPath({ utterance: u.id, tier }, "wav")]);
      return { utterance: u.id, tier, voice, seconds: duration(webm) };
    }),
  );
  console.log(`[synth] ${jobs.length} clips`);
  const clips = await pool(jobs, 3);
  writeFileSync(join(CLIPS, "manifest.json"), JSON.stringify(clips, null, 2));
  console.log(`[synth] wrote ${CLIPS}/ — ${clips.reduce((s, c) => s + c.seconds, 0).toFixed(0)} s of audio`);
}

// ---------------------------------------------------------------------------
// stt
// ---------------------------------------------------------------------------

interface SttConfig {
  via: "stt" | "chat";
  model: string;
  context: boolean;
  language?: string;
  effort?: string;
  /** What is uploaded: the browser's own recording (webm), or it converted to wav. */
  format?: "webm" | "wav";
  /** Leave out the line the learner is answering, to measure what it is worth. */
  blind?: boolean;
  /** Which `chatInstructions` it ran with — they changed between runs. */
  prompt?: string;
  /** OpenRouter `service_tier` (chat only), e.g. "priority". */
  service?: string;
}

interface SttResult {
  utterance: string;
  tier: Tier;
  ms: number;
  text?: string;
  cost?: number;
  error?: string;
}

interface SttRun {
  label: string;
  createdAt: string;
  config: SttConfig;
  results: SttResult[];
}

function contextOf(u: Utterance, blind = false): TranscriptionContext {
  return { level: u.level, nativeLanguage: NATIVE_LANGUAGE, replyingTo: blind ? null : u.replyingTo };
}

/**
 * `--via chat` runs the production prompt (`transcriptionInstructions`), which
 * came out of these: v1 had no rule about added words, v2 added "never add a
 * word they didn't say". Results from before keep the version they ran with.
 */
const CHAT_PROMPT_VERSION = "production";

/**
 * How the dedicated speech-to-text models were given the context, through
 * their `prompt` (forwarded by OpenRouter to OpenAI, Groq, Together, Azure
 * OpenAI and, as a system message, Alibaba; ignored by the others).
 */
function sttContextPrompt(ctx: TranscriptionContext): string {
  const parts = [
    `A voice message from someone learning English (native language: ${ctx.nativeLanguage}; English level ${ctx.level}), chatting with a person they have just met.`,
    "They speak English with a strong accent, sometimes say a word in their own language, and make the grammar mistakes of their level; the transcript keeps their words exactly as they said them.",
  ];
  const line = ctx.replyingTo?.trim();
  if (line) parts.push(`The other person just said: "${line.slice(0, 600)}"`);
  return parts.join(" ");
}

/** A dedicated speech-to-text model, on OpenRouter's `/audio/transcriptions`. */
async function transcribeViaStt(config: SttConfig, clip: Clip, u: Utterance) {
  const format = config.format ?? "webm";
  const res = await fetch(`${API}/audio/transcriptions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: config.model,
      input_audio: { data: readFileSync(clipPath(clip, format)).toString("base64"), format },
      ...(config.language ? { language: config.language } : {}),
      ...(config.context ? { prompt: sttContextPrompt(contextOf(u, config.blind)) } : {}),
      temperature: 0,
    }),
  });
  const body = (await res.json()) as { text?: string; usage?: { cost?: number }; error?: { message?: string } };
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body.error?.message ?? ""}`);
  return { text: (body.text ?? "").trim(), cost: body.usage?.cost };
}

async function stt(label: string, flags: Map<string, string[]>) {
  const model = flags.get("model")?.[0];
  if (!model) throw new Error("Pass --model <openrouter id>.");
  const config: SttConfig = {
    via: flags.get("via")?.[0] === "chat" ? "chat" : "stt",
    model,
    context: flags.has("context"),
    language: flags.get("lang")?.[0],
    effort: flags.get("effort")?.[0],
    ...(flags.get("format")?.[0] === "wav" ? { format: "wav" as const } : {}),
    ...(flags.has("blind") ? { blind: true } : {}),
    ...(flags.get("via")?.[0] === "chat" ? { prompt: CHAT_PROMPT_VERSION } : {}),
    ...(flags.get("service")?.[0] ? { service: flags.get("service")![0] } : {}),
  };
  const tier = flags.get("tier")?.[0];
  const file = join(OUT_DIR, `stt-${label}.json`);
  // Resumable: clips this label already transcribed are kept, not paid for twice.
  const previous = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as SttRun) : null;
  if (previous && JSON.stringify(previous.config) !== JSON.stringify(config)) {
    throw new Error(`${file} was run with another configuration; pick a new label.`);
  }
  const done = (previous?.results ?? []).filter((r) => r.text !== undefined);
  const isDone = (c: Clip) => done.some((r) => r.utterance === c.utterance && r.tier === c.tier);
  const clips = loadClips().filter((c) => (!tier || c.tier === tier) && !isDone(c));

  const jobs = clips.map((clip) => async (): Promise<SttResult> => {
    const u = UTTERANCES.find((x) => x.id === clip.utterance)!;
    const startedAt = Date.now();
    try {
      return await patiently(() => {
        const calls: ModelCallRecord[] = [];
        return scope.run(calls, async () => {
          const attemptAt = Date.now();
          if (config.via === "stt") {
            const { text, cost } = await transcribeViaStt(config, clip, u);
            return { utterance: clip.utterance, tier: clip.tier, ms: Date.now() - attemptAt, text, cost };
          }
          // The production function, on the route given on the command line.
          const route: ModelRoute = {
            model,
            reasoning: (config.effort ?? "minimal") as ReasoningEffort,
            ...(config.service === "priority" ? { serviceTier: "priority" as const } : {}),
            fallbacks: [],
          };
          const text = await transcribeLearner(readFileSync(clipPath(clip, "wav")), contextOf(u, config.blind), {
            route,
          });
          const cost = calls.reduce((s, c) => s + (c.cost ?? 0), 0);
          return { utterance: clip.utterance, tier: clip.tier, ms: Date.now() - attemptAt, text, cost };
        });
      });
    } catch (error) {
      return {
        utterance: clip.utterance,
        tier: clip.tier,
        ms: Date.now() - startedAt,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });

  console.log(`[stt] ${label}: ${jobs.length} clips on ${model}${done.length ? ` (${done.length} kept from before)` : ""}`);
  const concurrency = Number(flags.get("concurrency")?.[0] ?? CONCURRENCY);
  const results = [...done, ...(await pool(jobs, concurrency))];
  const run: SttRun = { label, createdAt: new Date().toISOString(), config, results };
  writeFileSync(file, JSON.stringify(run, null, 2));
  const spent = results.reduce((s, r) => s + (r.cost ?? 0), 0);
  const failed = results.filter((r) => r.error).length;
  console.log(`[stt] wrote ${file} — $${spent.toFixed(4)} in total${failed ? `, ${failed} failed` : ""}`);
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

const NUMBERS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const FILLERS = new Set(["uh", "um", "uhm", "hmm", "hm", "ah", "eh", "er", "erm", "mm"]);
const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, "i am"],
  [/\b(it|that|what|there|he|she|who|where|here)'s\b/g, "$1 is"],
  [/\bcan't\b/g, "can not"],
  [/\bcannot\b/g, "can not"],
  [/\bwon't\b/g, "will not"],
  [/\b(\w+)n't\b/g, "$1 not"],
  [/\b(\w+)'re\b/g, "$1 are"],
  [/\b(\w+)'ll\b/g, "$1 will"],
  [/\b(\w+)'ve\b/g, "$1 have"],
  [/\b(\w+)'d\b/g, "$1 would"],
];

/**
 * Lowercase words with no accents, punctuation or hesitation sounds, numbers
 * spelled out and contractions expanded: "I'm" for a spoken "I am" is not what
 * this benchmark is about, a dropped or added word is.
 */
function words(text: string): string[] {
  let t = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’‘`]/g, "'");
  t = t.replace(/[^\p{L}\p{N}\s']/gu, " ");
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  t = t.replace(/'/g, " ").replace(/\b\d+\b/g, (d) => NUMBERS[Number(d)] ?? d);
  return t.split(/\s+/).filter((w) => w && !FILLERS.has(w));
}

function wordErrorRate(reference: string, hypothesis: string): number {
  const r = words(reference);
  const h = words(hypothesis);
  let prev = Array.from({ length: h.length + 1 }, (_, j) => j);
  for (let i = 1; i <= r.length; i++) {
    const cur = [i];
    for (let j = 1; j <= h.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return r.length ? prev[h.length] / r.length : 0;
}

const contains = (text: string, phrase: string) =>
  ` ${words(text).join(" ")} `.includes(` ${words(phrase).join(" ")} `);

type MistakeOutcome = "kept" | "fixed" | "lost";

function mistakeOutcome(text: string, m: Mistake): MistakeOutcome {
  if (m.fixed.some((f) => contains(text, f))) return "fixed";
  return contains(text, m.keep) ? "kept" : "lost";
}

function scoreStt(r: SttResult) {
  const u = UTTERANCES.find((x) => x.id === r.utterance)!;
  const text = r.text ?? "";
  return {
    wer: wordErrorRate(u.said, text),
    outcomes: u.mistakes.map((m) => mistakeOutcome(text, m)),
    portuguese: u.portuguese.map((p) => contains(text, p)),
  };
}

// ---------------------------------------------------------------------------
// tts
// ---------------------------------------------------------------------------

/** Persona lines as the chat model writes them: short, spoken, at A2. */
const PERSONA_LINES = [
  "Oh no, that's a long day. I worked late too. Do you want a coffee? This one is on me.",
  "Ha, I know that bus! It's always late. I live near the station, so I walk every day.",
  "Really? My grandmother made rice and beans every Sunday. What do you like to cook?",
  "Hmm, I don't agree. Winter is the best time here. The city is quiet, and the snow is beautiful.",
];

interface Judgement {
  accent: "american" | "british" | "australian" | "other native" | "non-native";
  naturalness: number;
  clarity: number;
  pace: "too slow" | "good" | "too fast";
  glitches: string;
}

interface TtsResult {
  line: number;
  firstByteMs?: number;
  ms: number;
  bytes?: number;
  seconds?: number;
  generationId?: string;
  cost?: number;
  heard?: string;
  wer?: number;
  judge?: Judgement;
  error?: string;
}

interface TtsRun {
  label: string;
  createdAt: string;
  config: { model: string; voice: string; speed?: number; instructions?: string };
  results: TtsResult[];
}

async function generationCost(id: string): Promise<number | undefined> {
  for (let attempt = 0; attempt < 5; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const res = await fetch(`${API}/generation?id=${encodeURIComponent(id)}`, { headers: authHeaders(false) });
    if (res.ok) {
      const body = (await res.json()) as { data?: { total_cost?: number } };
      if (typeof body.data?.total_cost === "number") return body.data.total_cost;
    }
  }
  return undefined;
}

async function judgeVoice(mp3: Buffer, line: string): Promise<Judgement> {
  const res = await fetch(`${API}/chat/completions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: JUDGE_MODEL,
      reasoning: { effort: "low" },
      max_tokens: 3000,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: [
                "You are a phonetician judging a synthetic voice for an app where Brazilian learners of English talk with a character, and must hear a clear, natural AMERICAN English accent.",
                `The voice is reading: "${line}"`,
                "Listen and report: the accent you hear; naturalness from 1 (robotic) to 5 (indistinguishable from a person chatting); clarity for an intermediate learner from 1 (hard to follow) to 5 (every word easy to catch); the pace for that learner; and any glitches (mispronounced words, odd pauses, clipped endings) — empty when none.",
              ].join("\n"),
            },
            { type: "input_audio", input_audio: { data: mp3.toString("base64"), format: "mp3" } },
          ],
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "judgement",
          strict: true,
          schema: {
            type: "object",
            properties: {
              accent: { type: "string", enum: ["american", "british", "australian", "other native", "non-native"] },
              naturalness: { type: "integer", minimum: 1, maximum: 5 },
              clarity: { type: "integer", minimum: 1, maximum: 5 },
              pace: { type: "string", enum: ["too slow", "good", "too fast"] },
              glitches: { type: "string" },
            },
            required: ["accent", "naturalness", "clarity", "pace", "glitches"],
            additionalProperties: false,
          },
        },
      },
    }),
  });
  const body = (await res.json()) as { choices?: { message: { content: string } }[]; error?: { message: string } };
  if (!res.ok || !body.choices) throw new Error(body.error?.message ?? `judge HTTP ${res.status}`);
  return JSON.parse(body.choices[0].message.content) as Judgement;
}

async function hear(mp3: Buffer): Promise<string> {
  const res = await fetch(`${API}/audio/transcriptions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: ROUND_TRIP_MODEL,
      input_audio: { data: mp3.toString("base64"), format: "mp3" },
      language: "en",
    }),
  });
  const body = (await res.json()) as { text?: string; error?: { message: string } };
  if (!res.ok) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  return body.text ?? "";
}

async function tts(label: string, flags: Map<string, string[]>) {
  const model = flags.get("model")?.[0];
  const voice = flags.get("voice")?.[0];
  if (!model || !voice) throw new Error("Pass --model <openrouter id> --voice <voice id>.");
  const speed = flags.has("speed") ? Number(flags.get("speed")![0]) : undefined;
  const instructions = flags.get("instructions")?.[0];
  const dir = join(OUT_DIR, "tts", label);
  mkdirSync(dir, { recursive: true });

  const lines = PERSONA_LINES.slice(0, Number(flags.get("lines")?.[0] ?? PERSONA_LINES.length));
  const jobs = lines.map((line, i) => async (): Promise<TtsResult> => {
    const startedAt = Date.now();
    try {
      const res = await fetch(`${API}/audio/speech`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          model,
          voice,
          input: line,
          response_format: "mp3",
          ...(speed !== undefined ? { speed } : {}),
          ...(instructions ? { instructions } : {}),
        }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let firstByteMs: number | undefined;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value?.length) {
          firstByteMs ??= Date.now() - startedAt;
          chunks.push(value);
        }
      }
      const ms = Date.now() - startedAt;
      const mp3 = Buffer.concat(chunks);
      const file = join(dir, `${i}.mp3`);
      writeFileSync(file, mp3);
      const generationId = res.headers.get("x-generation-id") ?? undefined;
      const [heard, judge, cost] = await Promise.all([
        hear(mp3).catch(() => undefined),
        judgeVoice(mp3, line).catch((e: unknown) => {
          console.log(`\n[tts] judge failed: ${e instanceof Error ? e.message : e}`);
          return undefined;
        }),
        generationId ? generationCost(generationId) : Promise.resolve(undefined),
      ]);
      return {
        line: i,
        firstByteMs,
        ms,
        bytes: mp3.length,
        seconds: duration(file),
        generationId,
        cost,
        heard,
        wer: heard !== undefined ? wordErrorRate(line, heard) : undefined,
        judge,
      };
    } catch (error) {
      return { line: i, ms: Date.now() - startedAt, error: error instanceof Error ? error.message : String(error) };
    }
  });

  console.log(`[tts] ${label}: ${model} / ${voice}`);
  // One at a time: time to first byte is the number that matters, and parallel
  // requests to one provider would inflate it.
  const results = await pool(jobs, 1);
  const run: TtsRun = { label, createdAt: new Date().toISOString(), config: { model, voice, speed, instructions }, results };
  writeFileSync(join(OUT_DIR, `tts-${label}.json`), JSON.stringify(run, null, 2));
  console.log(`[tts] wrote ${OUT_DIR}/tts-${label}.json (audio in ${dir}/)`);
}

// ---------------------------------------------------------------------------
// duel — two `tts` runs, line by line, blind, order alternated
// ---------------------------------------------------------------------------

interface Duel {
  a: string;
  b: string;
  verdicts: { line: number; winner: "a" | "b" | "tie"; reason: string }[];
}

async function duel(labelA: string, labelB: string) {
  const verdicts: Duel["verdicts"] = [];
  for (let line = 0; line < PERSONA_LINES.length; line++) {
    const swap = line % 2 === 1;
    const [first, second] = swap ? [labelB, labelA] : [labelA, labelB];
    const clip = (label: string) => readFileSync(join(OUT_DIR, "tts", label, `${line}.mp3`)).toString("base64");
    const res = await patiently(async () => {
      const r = await fetch(`${API}/chat/completions`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          model: JUDGE_MODEL,
          reasoning: { effort: "low" },
          max_tokens: 3000,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: [
                    "Two synthetic voices read the same line for a character in an app where Brazilian learners of English practise conversation. The learner must hear a natural, clear American English speaker, chatting casually.",
                    `The line: "${PERSONA_LINES[line]}"`,
                    "Which recording sounds more like a real American person chatting — natural rhythm and intonation, warm, every word easy to catch? Call it a tie when neither is meaningfully better. In `reason`, under 25 words, say what decided it, without naming A or B.",
                    "Recording A:",
                  ].join("\n"),
                },
                { type: "input_audio", input_audio: { data: clip(first), format: "mp3" } },
                { type: "text", text: "Recording B:" },
                { type: "input_audio", input_audio: { data: clip(second), format: "mp3" } },
              ],
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "verdict",
              strict: true,
              schema: {
                type: "object",
                properties: { winner: { type: "string", enum: ["A", "B", "tie"] }, reason: { type: "string" } },
                required: ["winner", "reason"],
                additionalProperties: false,
              },
            },
          },
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return r.json() as Promise<{ choices: { message: { content: string } }[] }>;
    });
    const v = JSON.parse(res.choices[0].message.content) as { winner: "A" | "B" | "tie"; reason: string };
    const winner = v.winner === "tie" ? "tie" : (v.winner === "A") !== swap ? "a" : "b";
    verdicts.push({ line, winner, reason: v.reason });
    process.stdout.write(".");
  }
  process.stdout.write("\n");
  writeFileSync(join(OUT_DIR, `duel-${labelA}__${labelB}.json`), JSON.stringify({ a: labelA, b: labelB, verdicts }, null, 2));
  const n = (w: string) => verdicts.filter((x) => x.winner === w).length;
  console.log(`[duel] ${labelA} ${n("a")} × ${n("b")} ${labelB} (${n("tie")} ties)`);
  for (const v of verdicts) console.log(`   ${v.line}: ${v.winner === "tie" ? "tie" : v.winner === "a" ? labelA : labelB} — ${v.reason}`);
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
const pc = (x: number) => (Number.isNaN(x) ? "-" : `${(x * 100).toFixed(0)}%`);

function runsOf<T>(prefix: string): T[] {
  if (!existsSync(OUT_DIR)) return [];
  return readdirSync(OUT_DIR)
    .filter((f) => f.startsWith(prefix) && f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(OUT_DIR, f), "utf8")) as T);
}

function describeStt(c: SttConfig): string {
  const blind = c.blind ? " blind" : "";
  if (c.via === "chat") {
    return `${c.model} (chat${c.effort ? `@${c.effort}` : ""} ${c.prompt ?? "v1"}${c.service ? ` ${c.service}` : ""})${blind}`;
  }
  return `${c.model}${c.context ? " +context" : ""}${c.language ? ` lang=${c.language}` : ""}${c.format ? ` ${c.format}` : ""}${blind}`;
}

function report(flags: Map<string, string[]>) {
  const clips = existsSync(join(CLIPS, "manifest.json")) ? loadClips() : [];
  const secondsOf = (r: SttResult) => clips.find((c) => c.utterance === r.utterance && c.tier === r.tier)?.seconds ?? NaN;
  const details = flags.get("details")?.[0]?.split(",") ?? [];

  const sttRuns = runsOf<SttRun>("stt-");
  if (sttRuns.length) {
    console.log("\n## Speech to text — lower WER is better; FIXED hides a mistake from the correction card");
    const rows = sttRuns.map((run) => {
      const ok = run.results.filter((r) => r.text !== undefined);
      const scored = ok.map((r) => ({ r, ...scoreStt(r) }));
      const byTier = (t: Tier) => scored.filter((x) => x.r.tier === t);
      const outcomes = scored.flatMap((x) => x.outcomes);
      const pt = scored.flatMap((x) => x.portuguese);
      const cost = avg(ok.map((r) => r.cost ?? NaN).filter((x) => !Number.isNaN(x)));
      const perMin = avg(ok.map((r) => ((r.cost ?? NaN) / secondsOf(r)) * 60).filter((x) => !Number.isNaN(x)));
      return {
        run,
        hard: avg(byTier("hard").map((x) => x.wer)),
        line: [
          describeStt(run.config).padEnd(56),
          `WER hard ${pc(avg(byTier("hard").map((x) => x.wer))).padStart(4)}`,
          `mild ${pc(avg(byTier("mild").map((x) => x.wer))).padStart(4)}`,
          `mistakes kept/fixed/lost ${["kept", "fixed", "lost"].map((o) => outcomes.filter((x) => x === o).length).join("/")}`,
          `portuguese ${pt.filter(Boolean).length}/${pt.length}`,
          `p50 ${s1(pct(ok.map((r) => r.ms), 50))} p90 ${s1(pct(ok.map((r) => r.ms), 90))}`,
          `$${cost.toFixed(5)}/clip ($${perMin.toFixed(4)}/min)`,
          `errors ${run.results.length - ok.length}`,
        ].join(" | "),
      };
    });
    rows.sort((a, b) => (Number.isNaN(a.hard) ? 1 : Number.isNaN(b.hard) ? -1 : a.hard - b.hard));
    for (const row of rows) console.log(`${row.run.label.padEnd(18)} ${row.line}`);

    for (const label of details) {
      const run = sttRuns.find((r) => r.label === label);
      if (!run) continue;
      console.log(`\n### ${label} — ${describeStt(run.config)}`);
      for (const r of run.results) {
        const u = UTTERANCES.find((x) => x.id === r.utterance)!;
        if (r.text === undefined) {
          console.log(`  ${r.utterance}.${r.tier}: ERROR ${r.error}`);
          continue;
        }
        const s = scoreStt(r);
        const marks = s.outcomes.map((o) => (o === "kept" ? "✓" : o === "fixed" ? "FIXED" : "lost")).join(",");
        console.log(`  ${`${r.utterance}.${r.tier}`.padEnd(13)} WER ${pc(s.wer).padStart(4)} [${marks}]  ${r.text}`);
        if (s.wer > 0) console.log(`  ${"".padEnd(13)}          said:  ${u.said}`);
      }
    }
  }

  const ttsRuns = runsOf<TtsRun>("tts-");
  if (ttsRuns.length) {
    console.log("\n## Text to speech — the persona's voice");
    for (const run of ttsRuns) {
      const ok = run.results.filter((r) => !r.error);
      const judged = ok.flatMap((r) => (r.judge ? [r.judge] : []));
      const chars = ok.reduce((s, r) => s + PERSONA_LINES[r.line].length, 0);
      const cost = ok.reduce((s, r) => s + (r.cost ?? 0), 0);
      const accents = new Map<string, number>();
      for (const j of judged) accents.set(j.accent, (accents.get(j.accent) ?? 0) + 1);
      console.log(
        [
          `${run.label.padEnd(18)} ${`${run.config.model} ${run.config.voice}${run.config.speed ? ` x${run.config.speed}` : ""}`.padEnd(58)}`,
          `first byte p50 ${s1(pct(ok.map((r) => r.firstByteMs ?? NaN).filter((x) => !Number.isNaN(x)), 50))}`,
          `total p50 ${s1(pct(ok.map((r) => r.ms), 50))}`,
          `$${((cost / Math.max(chars, 1)) * 1000).toFixed(4)}/1k chars`,
          `heard WER ${pc(avg(ok.map((r) => r.wer ?? NaN).filter((x) => !Number.isNaN(x))))}`,
          `accent ${[...accents].map(([a, n]) => `${a} ${n}`).join(", ") || "-"}`,
          `natural ${avg(judged.map((j) => j.naturalness)).toFixed(1)}`,
          `clear ${avg(judged.map((j) => j.clarity)).toFixed(1)}`,
          `pace ${judged.map((j) => j.pace).join("/")}`,
          `errors ${run.results.length - ok.length}`,
        ].join(" | "),
      );
      for (const j of judged) if (j.glitches.trim()) console.log(`${"".padEnd(19)}glitch: ${j.glitches}`);
      for (const r of run.results) if (r.error) console.log(`${"".padEnd(19)}ERROR: ${r.error}`);
    }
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
      const value = argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[++i] : "";
      flags.set(key, [...(flags.get(key) ?? []), value]);
    } else positional.push(a);
  }
  return { positional, flags };
}

const [command, ...rest] = process.argv.slice(2);
const { positional, flags } = parseArgs(rest);
if (command === "synth") await synth();
else if (command === "stt" && positional[0]) await stt(positional[0], flags);
else if (command === "tts" && positional[0]) await tts(positional[0], flags);
else if (command === "duel" && positional[1]) await duel(positional[0], positional[1]);
else if (command === "report") report(flags);
else {
  const source = readFileSync(new URL(import.meta.url), "utf8").split("\n");
  console.log(source.slice(0, source.indexOf(" */") + 1).join("\n"));
  process.exit(1);
}
