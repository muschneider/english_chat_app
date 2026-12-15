import { useSyncExternalStore } from "react";
import type { SceneView } from "@/lib/scene";
import { setAudioSession } from "./recorder";

/**
 * The persona's voice, played while it downloads.
 *
 * GET /api/speech streams raw 16-bit PCM as it is synthesized; each piece is
 * scheduled on the Web Audio clock right behind the previous one, so a line
 * starts once its first ~0.15 s has arrived instead of once all of it has. One
 * request per line, and the browser caches it for "Listen" again.
 *
 * The same AudioContext records the microphone (recorder.ts). Browsers only
 * let audio start inside a user gesture — on iOS, the context itself — so it
 * is resumed when the learner presses the talk button (`unlock`), and is still
 * allowed to play the reply that comes back seconds later.
 *
 * Browser-only: import it from client components.
 */

export interface VoiceState {
  /** The message whose audio is on its way. */
  loadingId: string | null;
  /** The message being heard right now. */
  speakingId: string | null;
}

type Gender = SceneView["gender"];

const IDLE: VoiceState = { loadingId: null, speakingId: null };
/** Held back before playback starts, against an uneven connection. */
const LEAD_SECONDS = 0.15;
/** The smallest piece worth scheduling: 0.1 s at 24 kHz. */
const MIN_SAMPLES = 2400;
/** What /api/speech sends when the response doesn't say. */
const DEFAULT_RATE = 24_000;

interface Playback {
  id: string;
  abort: AbortController;
  sources: AudioBufferSourceNode[];
}

class PersonaVoice {
  private ctx: AudioContext | null = null;
  private state: VoiceState = IDLE;
  private playback: Playback | null = null;
  private readonly listeners = new Set<() => void>();

  /** The one AudioContext, made on first use. */
  context(): AudioContext {
    if (!this.ctx || this.ctx.state === "closed") {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    return this.ctx;
  }

  /** Call inside a press or a click: it's what lets audio play afterwards. */
  unlock(): AudioContext {
    const ctx = this.context();
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    return ctx;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.state;

  private set(state: VoiceState) {
    this.state = state;
    for (const listener of this.listeners) listener();
  }

  /** Silence, now: whatever is playing or still downloading. */
  stop(): void {
    const playback = this.playback;
    this.playback = null;
    if (playback) {
      playback.abort.abort();
      for (const source of playback.sources) {
        try {
          source.stop();
        } catch {
          // Already finished.
        }
      }
    }
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    if (this.state !== IDLE) this.set(IDLE);
  }

  /**
   * Say the persona's message `id`. `text` is the same line, and `gender` the
   * persona's, for the browser's own voice to read it if the real one can't be
   * had. Resolves when it has been heard to the end, or stopped.
   */
  async play(id: string, text: string, gender?: Gender): Promise<void> {
    this.stop();
    const playback: Playback = { id, abort: new AbortController(), sources: [] };
    this.playback = playback;
    this.set({ loadingId: id, speakingId: null });
    const current = () => this.playback === playback;
    const speaking = () => {
      if (current() && this.state.speakingId !== id) this.set({ loadingId: null, speakingId: id });
    };

    try {
      const ctx = this.context();
      if (!isRunning(ctx)) {
        // Outside a gesture, iOS may leave this pending for good.
        await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 800))]);
        if (!isRunning(ctx)) throw new Error("audio is locked until the next tap");
      }
      setAudioSession("playback");

      const res = await fetch(`/api/speech?messageId=${encodeURIComponent(id)}`, {
        signal: playback.abort.signal,
      });
      if (!res.ok || !res.body) throw new Error(`speech HTTP ${res.status}`);
      const rate = sampleRateOf(res.headers.get("content-type"));
      const reader = res.body.getReader();

      let carry: number | null = null;
      let pending: Float32Array[] = [];
      let pendingLength = 0;
      let nextStart = 0;
      const schedule = () => {
        if (pendingLength === 0) return;
        const buffer = ctx.createBuffer(1, pendingLength, rate);
        const channel = buffer.getChannelData(0);
        let offset = 0;
        for (const piece of pending) {
          channel.set(piece, offset);
          offset += piece.length;
        }
        pending = [];
        pendingLength = 0;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        // The first piece, or the network fell behind: start a little ahead.
        if (nextStart < ctx.currentTime + 0.02) nextStart = ctx.currentTime + LEAD_SECONDS;
        source.start(nextStart);
        nextStart += buffer.duration;
        playback.sources.push(source);
        speaking();
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (!current()) return;
        if (done) break;
        const decoded = pcm16(value, carry);
        carry = decoded.carry;
        pending.push(decoded.samples);
        pendingLength += decoded.samples.length;
        if (pendingLength >= MIN_SAMPLES) schedule();
      }
      schedule();

      const last = playback.sources.at(-1);
      if (!last) throw new Error("the line came back without audio");
      await new Promise<void>((resolve) => {
        last.onended = () => resolve();
        playback.abort.signal.addEventListener("abort", () => resolve());
      });
    } catch (error) {
      if (!current()) return;
      console.warn("[voice] falling back to the browser's voice:", error);
      await speakWithBrowser(text, gender, playback.abort.signal, speaking);
    } finally {
      if (current()) {
        this.playback = null;
        this.set(IDLE);
      }
    }
  }
}

function isRunning(ctx: AudioContext): boolean {
  return ctx.state === "running";
}

/** "audio/pcm;rate=24000;channels=1" → 24000. */
function sampleRateOf(contentType: string | null): number {
  const rate = Number(/rate=(\d+)/.exec(contentType ?? "")?.[1]);
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_RATE;
}

/**
 * Little-endian 16-bit samples to floats. A network chunk can end halfway
 * through a sample: that byte is carried over to the next chunk.
 */
function pcm16(bytes: Uint8Array, carry: number | null): { samples: Float32Array; carry: number | null } {
  let data = bytes;
  if (carry !== null) {
    data = new Uint8Array(bytes.length + 1);
    data[0] = carry;
    data.set(bytes, 1);
  }
  const count = data.length >> 1;
  const samples = new Float32Array(count);
  const view = new DataView(data.buffer, data.byteOffset, count * 2);
  for (let i = 0; i < count; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
  return { samples, carry: data.length % 2 === 1 ? data[data.length - 1] : null };
}

/**
 * The browsers' English voices, by gender. Browsers don't say whether a voice
 * is a man's or a woman's, so this goes by their names: Windows and Edge
 * (Zira, Aria, David, Guy…), macOS and iOS (Samantha, Aaron…) and Chrome's own
 * ("Google UK English Female"). Novelty and children's voices (Albert, Junior,
 * Ana…) are left out on purpose.
 */
const BROWSER_VOICE_NAMES: Record<Gender, RegExp> = {
  female: anyWord([
    "female", "google us english",
    // Windows and Edge
    "zira", "aria", "jenny", "michelle", "emma", "ava", "libby", "sonia", "hazel", "susan",
    "catherine", "natasha", "clara", "linda", "heera", "neerja",
    // macOS and iOS
    "samantha", "allison", "nicky", "victoria", "karen", "moira", "tessa", "fiona", "veena",
    "kate", "serena", "martha", "flo", "sandy", "shelley", "kathy", "vicki", "agnes",
  ]),
  male: anyWord([
    "male",
    // Windows and Edge
    "david", "mark", "guy", "christopher", "eric", "roger", "steffan", "andrew", "brian",
    "ryan", "thomas", "william", "liam", "prabhat", "george", "james", "richard", "ravi",
    // macOS and iOS
    "aaron", "alex", "tom", "evan", "nathan", "daniel", "arthur", "gordon", "lee", "oliver",
    "rishi", "reed", "eddy", "rocko", "fred", "ralph",
  ]),
};

/** Any of `words`, as a word of its own: "Male" is not in "Google UK English Female". */
function anyWord(words: readonly string[]): RegExp {
  return new RegExp(`\\b(${words.join("|")})\\b`, "i");
}

/** The browser's voices. Chrome lists none until it has loaded them, soon after it's first asked. */
function browserVoices(): Promise<SpeechSynthesisVoice[]> {
  const voices = speechSynthesis.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      speechSynthesis.removeEventListener("voiceschanged", done);
      resolve(speechSynthesis.getVoices());
    };
    const timer = setTimeout(done, 1000);
    speechSynthesis.addEventListener("voiceschanged", done);
  });
}

/** One of the browser's English voices of `gender` — an American one if it has one. */
function browserVoiceFor(
  gender: Gender,
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  const theirs = voices.filter(
    (voice) => /^en([-_]|$)/i.test(voice.lang) && BROWSER_VOICE_NAMES[gender].test(voice.name),
  );
  return theirs.find((voice) => /^en[-_]us$/i.test(voice.lang)) ?? theirs[0];
}

/**
 * The browser's own voice: robotic, but better than silence. A man's or a
 * woman's, like the persona, whenever the browser has an English one of
 * theirs; its default English voice when it doesn't.
 */
async function speakWithBrowser(
  text: string,
  gender: Gender | undefined,
  signal: AbortSignal,
  onStart: () => void,
): Promise<void> {
  if (typeof speechSynthesis === "undefined" || signal.aborted) return;
  const voice = gender ? browserVoiceFor(gender, await browserVoices()) : undefined;
  if (signal.aborted) return;
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice?.lang ?? "en-US";
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onstart = onStart;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    signal.addEventListener("abort", () => {
      speechSynthesis.cancel();
      resolve();
    });
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  });
}

/** The app's one voice player. */
export const personaVoice = new PersonaVoice();

/** Which message is loading or being heard, re-rendering as it changes. */
export function usePersonaVoice(): VoiceState {
  return useSyncExternalStore(personaVoice.subscribe, personaVoice.getSnapshot, () => IDLE);
}
