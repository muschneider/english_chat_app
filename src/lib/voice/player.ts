import { useSyncExternalStore } from "react";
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
   * Say the persona's message `id`. `text` is the same line, for the browser's
   * own voice to read if the real one can't be had. Resolves when it has been
   * heard to the end, or stopped.
   */
  async play(id: string, text: string): Promise<void> {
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
      await speakWithBrowser(text, playback.abort.signal, speaking);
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

/** The browser's own voice: robotic, but better than silence. */
function speakWithBrowser(text: string, signal: AbortSignal, onStart: () => void): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined" || signal.aborted) return resolve();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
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
