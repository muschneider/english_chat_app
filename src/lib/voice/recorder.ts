/**
 * The microphone, for push to talk: records while the button is held, and
 * hands back what the transcriber takes — WAV, 16 kHz, mono, 16-bit
 * (POST /api/transcribe).
 *
 * The samples are captured raw, by an AudioWorklet
 * (public/voice/pcm-capture.worklet.js), rather than with MediaRecorder: each
 * browser's MediaRecorder writes its own format (WebM in Chrome, MP4 in
 * Safari) that would only have to be decoded back into samples to make the
 * WAV. The same audio graph gives the level meter.
 *
 * Browser-only: import it from client components.
 */

const WORKLET_URL = "/voice/pcm-capture.worklet.js";
/** What speech recognition needs, at a third of the size of 48 kHz. */
const SAMPLE_RATE = 16_000;

export type MicrophoneProblem = "unsupported" | "denied" | "missing" | "busy";

export class MicrophoneError extends Error {
  constructor(readonly problem: MicrophoneProblem) {
    super(`Microphone unavailable: ${problem}`);
    this.name = "MicrophoneError";
  }
}

export interface Recording {
  wav: Blob;
  seconds: number;
  /** The loudest ~40 ms, as RMS from 0 to 1: whether anyone spoke at all. */
  peak: number;
}

export interface ActiveRecording {
  /** Stop, and get what was recorded. */
  stop(): Promise<Recording>;
  /** Stop, and throw it away. */
  cancel(): void;
}

function problemOf(error: unknown): MicrophoneProblem {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "unsupported";
}

/** iOS routes audio by "session": recording and playing want different ones. */
export function setAudioSession(type: "play-and-record" | "playback"): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = type;
  } catch {
    // Not settable here — the default routing still works.
  }
}

/** Contexts that already have the worklet loaded: it is loaded once per context. */
const ready = new WeakSet<AudioContext>();

/**
 * Open the microphone and start recording, on `context` — which must have
 * been resumed inside the press that started this (see `personaVoice.unlock`).
 * Throws a `MicrophoneError` when there's no microphone to record with.
 */
export async function startRecording(
  context: AudioContext,
  onLevel?: (level: number) => void,
): Promise<ActiveRecording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") {
    throw new MicrophoneError("unsupported");
  }

  setAudioSession("play-and-record");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    throw new MicrophoneError(problemOf(error));
  }

  try {
    if (!ready.has(context)) {
      await context.audioWorklet.addModule(WORKLET_URL);
      ready.add(context);
    }
  } catch {
    for (const track of stream.getTracks()) track.stop();
    throw new MicrophoneError("unsupported");
  }

  const source = context.createMediaStreamSource(stream);
  const capture = new AudioWorkletNode(context, "pcm-capture", {
    channelCount: 1,
    channelCountMode: "explicit",
    channelInterpretation: "speakers",
  });
  // A node that nothing listens to may never run: it goes to the speakers,
  // silenced, so the learner doesn't hear themselves.
  const mute = context.createGain();
  mute.gain.value = 0;
  source.connect(capture);
  capture.connect(mute);
  mute.connect(context.destination);

  const blocks: Float32Array[] = [];
  let peak = 0;
  let flushed: (() => void) | null = null;
  capture.port.onmessage = (event: MessageEvent<{ samples: Float32Array; level: number; last: boolean }>) => {
    const { samples, level, last } = event.data;
    if (samples.length > 0) blocks.push(samples);
    peak = Math.max(peak, level);
    onLevel?.(level);
    if (last) flushed?.();
  };

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    capture.port.onmessage = null;
    source.disconnect();
    capture.disconnect();
    mute.disconnect();
    for (const track of stream.getTracks()) track.stop();
  };

  return {
    async stop() {
      // The worklet still holds up to 40 ms of the last words.
      await new Promise<void>((resolve) => {
        flushed = resolve;
        capture.port.postMessage("flush");
        setTimeout(resolve, 300);
      });
      release();
      const samples = join(blocks);
      const { data, rate } = downsample(samples, context.sampleRate, SAMPLE_RATE);
      return { wav: encodeWav(data, rate), seconds: samples.length / context.sampleRate, peak };
    },
    cancel: release,
  };
}

function join(blocks: Float32Array[]): Float32Array {
  const out = new Float32Array(blocks.reduce((n, b) => n + b.length, 0));
  let offset = 0;
  for (const block of blocks) {
    out.set(block, offset);
    offset += block.length;
  }
  return out;
}

/**
 * Down to `to` Hz by averaging the samples each output sample spans — crude as
 * filters go, and plenty for speech recognition. A device already at or below
 * `to` keeps its own rate.
 */
function downsample(samples: Float32Array, from: number, to: number): { data: Float32Array; rate: number } {
  if (from <= to) return { data: samples, rate: from };
  const ratio = from / to;
  const out = new Float32Array(Math.floor(samples.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += samples[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return { data: out, rate: to };
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // size of the fmt chunk
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
