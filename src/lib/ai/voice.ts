import { generateText } from "ai";
import type { Gender, Persona } from "./persona";
import type { CEFRLevel } from "./schema";
import { MODEL_ROUTES, routeCall, type ModelCallOptions, type ModelRoute } from "./provider";
import { reportModelCall, reportVoiceCall } from "./usage";

/**
 * VOICE: the learner holds a button and talks; the persona talks back.
 *
 *   - `transcribeLearner` — what the learner said, as text. A language model
 *     that hears audio (`MODEL_ROUTES.transcribe`), not a speech-to-text
 *     model: it can be told what was just said to the learner, and that their
 *     mistakes must stay in the transcript.
 *   - `speakPersonaLine`  — one of the persona's lines, as audio
 *     (`SPEECH_ROUTE`), in the voice drawn for them when the conversation
 *     started (`rollVoice`): one of their gender's, the same to the end.
 *
 * Only what the persona SAYS is spoken. The correction and the suggestions stay
 * on screen, as text.
 *
 * Both choices were measured: `npm run bench:voice` (scripts/bench-voice.ts).
 */

const OPENROUTER_API = "https://openrouter.ai/api/v1";

function openRouterHeaders(): Record<string, string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Copy .env.example to .env.local and add your OpenRouter key (https://openrouter.ai/keys).",
    );
  }
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    // Same attribution headers as the language model calls (provider.ts).
    "HTTP-Referer": process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
    "X-Title": "English Conversation Tutor",
  };
}

/** The error OpenRouter sent back, readable. */
async function describeFailure(res: Response): Promise<string> {
  const body = await res.text().catch(() => "");
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    if (parsed.error?.message) return `HTTP ${res.status}: ${parsed.error.message}`;
  } catch {
    // Not JSON.
  }
  return `HTTP ${res.status}: ${body.slice(0, 200)}`;
}

// ---------------------------------------------------------------------------
// What the learner said.
// ---------------------------------------------------------------------------

/** What the transcriber is told about the recording. */
export interface TranscriptionContext {
  /** The learner's level, from their settings. */
  level: CEFRLevel;
  /** Their native language, as a human label ("Português (Brasil)"). */
  nativeLanguage: string;
  /** The persona's newest line: what the learner is most likely answering. */
  replyingTo?: string | null;
  /** The scene they started from — for their first message, before any reply. */
  scene?: string | null;
}

/**
 * The fixed part of the instructions. Measured as the "v2" prompt: the rule
 * against added words is there because the one mistake every transcriber kept
 * making was to give a Brazilian's subjectless "is very good" back its "it".
 */
const TRANSCRIBE_INSTRUCTIONS = `
You write down voice messages, word for word, for an app where people practise
English by chatting with someone they have just met. The speaker is learning
English — their native language and level are under [THE SPEAKER], below. They
have an accent and they make mistakes.

Write exactly what they said:
- Their words, in their order. Keep every grammar mistake, wrong word and
  missing word exactly as they said it — never correct, complete or improve
  their English. The app corrects them afterwards, and a corrected transcript
  hides the mistakes they need to see.
- Never add a word they didn't say, not even a small one the sentence seems to
  need: if they said "is very expensive" or "I need go", write exactly that, not
  "it's very expensive" or "I need to go".
- When their accent bends a word, write the English word they were trying to
  say ("beash" → "beach"). [THE CONVERSATION], below, tells you which word fits.
- Anything they say in another language stays in that language, spelled
  correctly.
- Leave out hesitation sounds (uh, um, hmm).
- Normal punctuation and capital letters.

You are not part of the conversation: never answer them and never comment.
Reply with the transcript only — or with nothing at all if there are no words in
the recording.
`.trim();

/** The whole instructions for one recording. */
export function transcriptionInstructions(ctx: TranscriptionContext): string {
  const conversation = ["[THE CONVERSATION]"];
  const line = ctx.replyingTo?.trim();
  const scene = ctx.scene?.trim();
  if (line) conversation.push(`The other person just said: ${JSON.stringify(line.slice(0, 1000))}`);
  else if (scene) {
    conversation.push(
      `Nobody has said anything yet. This is how the speaker met the other person: ${JSON.stringify(scene.slice(0, 1000))}`,
    );
  } else conversation.push("Nobody has said anything yet.");

  return [
    TRANSCRIBE_INSTRUCTIONS,
    ["[THE SPEAKER]", `native language: ${ctx.nativeLanguage}`, `English level: ${ctx.level}`].join("\n"),
    conversation.join("\n"),
  ].join("\n\n");
}

/**
 * What's left once the model's habits are taken off: wrapping quotes, a
 * "Transcript:" label, or a note about the recording ("(silence)") instead of
 * words. Nothing worth sending as a message is shorter than one letter.
 */
function cleanTranscript(text: string): string {
  let t = text.replace(/\s+/g, " ").trim();
  t = t.replace(/^(transcript|transcription)\s*:\s*/i, "");
  if (/^["“].*["”]$/.test(t)) t = t.slice(1, -1).trim();
  if (/^[[(][^\])]*[\])]$/.test(t)) return "";
  return /\p{L}/u.test(t) ? t : "";
}

/**
 * How much of a recording sounds like someone talking, in seconds: its 20 ms
 * frames clearly louder (2.5x) than its own background, the quietest tenth of
 * it. Free and instant — and enough to turn away silence and steady noise
 * before any model is asked, which matters because a model asked will make
 * something up (see `speechGate`).
 *
 * Calibrated on the benchmark's clips (scripts/bench-voice.ts) and on edge
 * cases: silence 0 s, café-like noise 0.02 s, a quiet "Yes." over that noise
 * 0.18 s, every real message 1.5 s or more.
 */
function speechSeconds(wav: Uint8Array): number {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let rate = 16_000;
  let data = -1;
  let length = 0;
  // RIFF chunks: "fmt " says the rate, "data" holds the 16-bit samples.
  for (let offset = 12; offset + 8 <= wav.byteLength; ) {
    const id = String.fromCharCode(...wav.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt " && offset + 16 <= wav.byteLength) rate = view.getUint32(offset + 12, true);
    if (id === "data") {
      data = offset + 8;
      length = Math.min(size, wav.byteLength - data);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (data < 0 || rate <= 0) return 0;

  const samples = Math.floor(length / 2);
  const frame = Math.max(1, Math.round(rate * 0.02));
  const levels: number[] = [];
  for (let start = 0; start + frame <= samples; start += frame) {
    let sum = 0;
    for (let i = start; i < start + frame; i++) {
      const s = view.getInt16(data + i * 2, true) / 32768;
      sum += s * s;
    }
    levels.push(Math.sqrt(sum / frame));
  }
  if (levels.length === 0) return 0;
  const floor = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.1)];
  const loud = Math.max(0.004, floor * 2.5);
  return levels.filter((level) => level > loud).length * (frame / rate);
}

/** Less than this of `speechSeconds` and nobody spoke. */
const MIN_SPEECH_SECONDS = 0.1;

/**
 * The speech gate: a speech-to-text model, asked alongside the transcriber
 * only whether anyone spoke at all.
 *
 * A language model that has been told what was just said to the learner hears
 * an answer in silence. Measured: given silence, or café noise, after "Hi!
 * Sorry, is this seat free?", gemini-3.8-flash (the fallback) wrote "Hi! Yes,
 * of course. Please sit down." — or something like it — 12 times out of 12,
 * whatever its instructions said, and so did a JSON "words_heard" variant.
 * gemini-4-hydrogen did better, but nothing here relies on that. Speech-to-text
 * models don't invent: gpt-transcribe returned nothing for both, and for
 * knocks on a table, yet kept a quiet "Yes." and "No, thanks." over the same
 * noise, and every one of the benchmark's 32 clips, Portuguese included.
 *
 * It answers in ~0.9 s, long before the transcript, so it costs no time; and
 * when the language model fails, its own transcript — rougher on a heavy
 * accent — stands in. Left without a language hint on purpose: it must hear a
 * sentence said in Portuguese, too.
 */
const SPEECH_GATE_MODEL = "openai/gpt-transcribe";

async function speechGate(wav: Uint8Array, signal: AbortSignal): Promise<string> {
  const startedAt = Date.now();
  try {
    const res = await fetch(`${OPENROUTER_API}/audio/transcriptions`, {
      method: "POST",
      headers: openRouterHeaders(),
      body: JSON.stringify({
        model: SPEECH_GATE_MODEL,
        input_audio: { data: Buffer.from(wav).toString("base64"), format: "wav" },
        temperature: 0,
      }),
      signal,
    });
    if (!res.ok) throw new Error(await describeFailure(res));
    const result = (await res.json()) as { text?: string; usage?: { seconds?: number; cost?: number } };
    reportVoiceCall({
      task: "transcribe",
      model: SPEECH_GATE_MODEL,
      startedAt,
      audioSeconds: result.usage?.seconds,
      cost: result.usage?.cost,
    });
    return cleanTranscript(result.text ?? "");
  } catch (error) {
    reportVoiceCall({ task: "transcribe", model: SPEECH_GATE_MODEL, startedAt, error });
    throw error;
  }
}

async function transcribeWithModel(
  wav: Uint8Array,
  context: TranscriptionContext,
  route: ModelRoute,
  signal: AbortSignal,
): Promise<string> {
  const startedAt = Date.now();
  try {
    const result = await generateText({
      ...routeCall(route),
      instructions: transcriptionInstructions(context),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Transcribe this voice message." },
            { type: "file", data: wav, mediaType: "audio/wav" },
          ],
        },
      ],
      temperature: 0,
      // A transcript is short; the headroom is for the model's own thinking.
      maxOutputTokens: 4096,
      maxRetries: 1,
      abortSignal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
    });
    reportModelCall({
      task: "transcribe",
      route,
      startedAt,
      usage: result.usage,
      providerMetadata: result.providerMetadata,
    });
    return cleanTranscript(result.text);
  } catch (error) {
    if (!signal.aborted) reportModelCall({ task: "transcribe", route, startedAt, error });
    throw error;
  }
}

/**
 * What the learner said, as text — empty when they said nothing.
 *
 * A recording with no speech in it never reaches a model (`speechSeconds`).
 * The rest goes to two models at once: the transcriber
 * (`MODEL_ROUTES.transcribe`), and the speech gate that says whether there is
 * anything to transcribe at all. When the gate hears nothing, the transcriber
 * is called off and the answer is empty, ~1 s after the request. When the gate
 * itself fails — OpenRouter refuses requests beyond what the balance can
 * reserve for them — the transcript is taken on trust: the loudness check has
 * already turned away silence and steady noise.
 *
 * `wav` is what the browser sends (lib/voice/recorder.ts): 16 kHz mono 16-bit
 * WAV, a format every audio model takes, made in the browser from the
 * microphone's raw samples.
 */
export async function transcribeLearner(
  wav: Uint8Array,
  context: TranscriptionContext,
  options: ModelCallOptions = {},
): Promise<string> {
  if (speechSeconds(wav) < MIN_SPEECH_SECONDS) return "";

  const route = options.route ?? MODEL_ROUTES.transcribe;
  const transcriber = new AbortController();

  const heard = speechGate(wav, AbortSignal.timeout(10_000)).then(
    (text) => {
      if (!text) transcriber.abort();
      return text;
    },
    (error: unknown) => {
      console.warn("[voice] speech gate unavailable; trusting the transcript", error);
      return null;
    },
  );
  const written = transcribeWithModel(wav, context, route, transcriber.signal);

  const [gateText, transcript] = await Promise.all([heard, written.catch((error: unknown) => error)]);
  if (gateText === "") return "";
  if (typeof transcript === "string") return transcript;
  if (gateText) {
    console.warn("[voice] transcriber failed; using the speech gate's transcript", transcript);
    return gateText;
  }
  throw transcript;
}

// ---------------------------------------------------------------------------
// The persona's voice.
// ---------------------------------------------------------------------------

/** A text-to-speech route (OpenRouter's `/audio/speech`). */
export interface SpeechRoute {
  /** OpenRouter model id. */
  model: string;
  /**
   * Tried in order when `model` fails before sending any audio. They must
   * speak the same voices: a persona can't change voice mid-conversation.
   */
  fallbacks: readonly string[];
}

/**
 * Which model speaks. Measured with `npm run bench:voice -- tts` and `duel`,
 * December 2026: four persona lines per voice, timed, transcribed back, and
 * judged blind by google/gemini-4-hydrogen — the accent heard, and pairwise
 * "which sounds more like a real American person chatting?", order alternated.
 *
 *                                first byte  $/1k chars  blind pairwise judge
 *   elevenlabs/eleven-v4-turbo   0.5–0.7 s   $0.04       beat flash-v2.5 3–1 with the same
 *                                                        voice, female and male    ← chosen
 *   elevenlabs/eleven-flash-v2.5 0.6 s       $0.04       beat MAI 7–1, Grok 4–0, Kokoro 6–2
 *                                                                                  ← fallback
 *   elevenlabs/eleven-v3-conv.   0.7 s       $0.04       tied flash 2–2; 2.2 s to finish
 *   x-ai/grok-voice-tts-1.0      0.6 s       $0.011      lost to ElevenLabs 0–4
 *   microsoft/mai-voice-2.1-flash 0.6–0.7 s  $0.015      lost to Grok 0–4
 *   deepgram/aura-2              0.8–1.0 s   $0.022      2.6–4.3 s to finish; clipped words
 *   hexgrad/kokoro-82m           0.5 s       $0.0007     won 5 of its 20 duels
 *
 * Every one of them was heard as American. v4-turbo takes no `speed`, but
 * speaks ~25% slower than flash-v2.5 on its own — slower than flash at 0.9x —
 * with natural pauses: right for a learner as it is.
 *
 * A reply of ~100 characters costs ~$0.004, more than the rest of the turn.
 * The cheapest voice that still sounds like a person is grok-voice-tts-1.0, at
 * about a quarter of that — but it has five voices of its own, not these.
 */
export const SPEECH_ROUTE: SpeechRoute = {
  model: "elevenlabs/eleven-v4-turbo",
  fallbacks: ["elevenlabs/eleven-flash-v2.5"],
};

/**
 * ElevenLabs "Infinity" voices — the ones ElevenLabs keeps: its default voices
 * (Sarah, Chris…) stop working on December 31, 2026, and these are their
 * official replacements. The judge heard every one of them as American, and
 * couldn't tell their ages apart, so a persona's voice follows their gender
 * only.
 */
const PERSONA_VOICES: Record<Gender, readonly string[]> = {
  female: [
    "g7LVvkPWALzPxOQbF6OE", // Jade — upbeat and natural
    "OZ0L6eISlOejga3XjDFt", // Talia — warm and soft
    "QtY3JBOUKEB5xzrRfOKc", // Maisie — friendly and casual
    "WQP7cQUF5aAS6Axh5yaa", // Elara — crisp
    "dvbL7qkNGZY1IqPGZAjM", // Elowen — upbeat and modern
  ],
  male: [
    "AaOhDHYJ1XLZk74lXhdE", // Caleb — trusted guide
    "l7kNoIfnJKPg7779LI2t", // Eddie — natural and helpful
    "7QN34D2r3hCNwbOYIeK0", // Warren — effortless and cool
    "ktkP7Nsj67dw2zcplQYt", // Lawrence — bright
    "FrS6cKLB1wg4WYgPa9GW", // Wyatt — seasoned
    "gOupLcAkjEnguROwi4oS", // Darian — warm and grounded
  ],
};

/**
 * How many of the learner's last people of the same gender a new one never
 * shares a voice with. With 5–6 voices a gender, 3–4 are left to draw from.
 */
const AVOID_RECENT_VOICES = 2;

/**
 * A new person's voice, drawn at random from their gender's — a woman always
 * gets a woman's voice, a man a man's — leaving out the ones the learner heard
 * from their last people of that gender. Drawn once, when the conversation
 * starts, and stored with the persona (`Persona.voice`).
 *
 * `recent` is the learner's previous personas, newest first.
 */
export function rollVoice(
  gender: Gender,
  recent: readonly Persona[] = [],
  random: () => number = Math.random,
): string {
  const pool = PERSONA_VOICES[gender];
  const heard = new Set(
    recent
      .filter((persona) => persona.gender === gender)
      .slice(0, AVOID_RECENT_VOICES)
      .map((persona) => voiceFor(persona)),
  );
  const fresh = pool.filter((voice) => !heard.has(voice));
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.floor(random() * choices.length)];
}

/**
 * The persona's voice, for every line they say: the one drawn for them
 * (`rollVoice`), as long as it is one of their gender's. People from before
 * voices were drawn keep the one they always had, picked from their name and
 * age.
 */
export function voiceFor(persona: Pick<Persona, "name" | "gender" | "age" | "voice">): string {
  const pool = PERSONA_VOICES[persona.gender];
  if (persona.voice && pool.includes(persona.voice)) return persona.voice;
  let hash = 2166136261;
  for (const ch of `${persona.name}|${persona.age}`) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return pool[(hash >>> 0) % pool.length];
}

export interface PersonaSpeech {
  /** 16-bit little-endian PCM, streamed as it is synthesized. */
  audio: ReadableStream<Uint8Array>;
  /** E.g. "audio/pcm;rate=24000;channels=1": the sample rate travels in it. */
  contentType: string;
}

/**
 * A persona's line, spoken. It streams: the first audio arrives ~0.6 s after
 * the request, long before the line is finished, and the browser plays it as
 * it comes (lib/voice/player.ts).
 *
 * PCM rather than MP3 so that the browser can play it while it downloads, with
 * Web Audio, everywhere. An <audio> element would stream MP3 too — except on
 * iOS, where Safari only plays media from a server that answers byte-range
 * requests, and a voice made on the fly would have to be synthesized (and paid
 * for) again for every range.
 */
export async function speakPersonaLine(
  text: string,
  voice: string,
  options: { route?: SpeechRoute } = {},
): Promise<PersonaSpeech> {
  const route = options.route ?? SPEECH_ROUTE;
  let lastError: unknown;
  for (const model of [route.model, ...route.fallbacks]) {
    const startedAt = Date.now();
    const servedBy = model === route.model ? undefined : model;
    // Only the wait for the audio to start is timed out; the audio itself
    // streams for as long as the line lasts.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(new Error("no audio after 15 s")), 15_000);
    try {
      const res = await fetch(`${OPENROUTER_API}/audio/speech`, {
        method: "POST",
        headers: openRouterHeaders(),
        body: JSON.stringify({ model, voice, input: text, response_format: "pcm" }),
        signal: abort.signal,
      });
      clearTimeout(timer);
      if (!res.ok || !res.body) throw new Error(await describeFailure(res));

      let firstByteAt: number | undefined;
      const meter = new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          firstByteAt ??= Date.now();
          controller.enqueue(chunk);
        },
        flush() {
          reportVoiceCall({
            task: "speech",
            model: route.model,
            servedBy,
            startedAt,
            firstByteAt,
            characters: text.length,
          });
        },
      });
      return {
        audio: res.body.pipeThrough(meter),
        contentType: res.headers.get("content-type") ?? "audio/pcm;rate=24000;channels=1",
      };
    } catch (error) {
      clearTimeout(timer);
      reportVoiceCall({
        task: "speech",
        model: route.model,
        servedBy,
        startedAt,
        characters: text.length,
        error,
      });
      lastError = error;
    }
  }
  throw lastError;
}
