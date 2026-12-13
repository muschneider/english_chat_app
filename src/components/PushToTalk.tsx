"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  MicrophoneError,
  startRecording,
  type ActiveRecording,
  type MicrophoneProblem,
  type Recording,
} from "@/lib/voice/recorder";
import { personaVoice } from "@/lib/voice/player";

/** Shorter than this is a tap on the button, not something said. */
const MIN_SECONDS = 0.4;
/** Recording stops and sends itself here. */
const MAX_SECONDS = 60;
/** Never louder than this (RMS) and nobody spoke: background hiss is ~0.001. */
const SILENCE = 0.004;
/** How far the finger slides away from the button to cancel. */
const CANCEL_DISTANCE = 80;

export type TalkProblem = MicrophoneProblem | "too-short" | "silent";

/** What to tell the learner, in their language: these are about the app, not English. */
export const TALK_PROBLEMS: Record<TalkProblem, string> = {
  "too-short": "Segure o botão enquanto fala e solte quando terminar.",
  silent: "Não ouvi nada. Fale mais perto do microfone.",
  denied:
    "O microfone está bloqueado. Libere o acesso no cadeado ao lado do endereço do site e tente de novo.",
  missing: "Nenhum microfone foi encontrado neste aparelho.",
  busy: "O microfone está sendo usado por outro app. Feche-o e tente de novo.",
  unsupported: "Este navegador não grava áudio. Use o Chrome, o Edge ou o Safari atualizados.",
};

export type TalkPhase = "idle" | "starting" | "recording" | "stopping";

/**
 * Push to talk: hold the button (or Space / Enter on it) and talk; let go to
 * send. Slide away from the button — or press Escape — to throw it away.
 */
export function usePushToTalk({
  disabled,
  onStart,
  onRecorded,
  onProblem,
}: {
  disabled: boolean;
  /** The learner started talking: anything still playing should stop. */
  onStart: () => void;
  onRecorded: (recording: Recording) => void;
  onProblem: (problem: TalkProblem) => void;
}) {
  const [phase, setPhase] = useState<TalkPhase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [cancelArmed, setCancelArmed] = useState(false);

  const recording = useRef<ActiveRecording | null>(null);
  /** The button is down. False the moment it is let go, even mid-start. */
  const held = useRef(false);
  const armed = useRef(false);
  /** Where the press began, and with which pointer: other fingers are ignored. */
  const origin = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const startedAt = useRef(0);

  const begin = useCallback(async () => {
    if (disabled || held.current) return;
    held.current = true;
    onStart();
    setPhase("starting");
    setLevel(0);
    // Inside the press: what lets the reply be played later.
    const context = personaVoice.unlock();
    try {
      const active = await startRecording(context, setLevel);
      if (!held.current) {
        // Let go while the microphone was opening (or while the browser asked
        // for permission, the first time).
        active.cancel();
        setPhase("idle");
        onProblem("too-short");
        return;
      }
      recording.current = active;
      startedAt.current = performance.now();
      setSeconds(0);
      setPhase("recording");
    } catch (error) {
      held.current = false;
      setPhase("idle");
      onProblem(error instanceof MicrophoneError ? error.problem : "unsupported");
    }
  }, [disabled, onStart, onProblem]);

  const end = useCallback(
    async (cancel: boolean) => {
      held.current = false;
      origin.current = null;
      armed.current = false;
      setCancelArmed(false);
      const active = recording.current;
      recording.current = null;
      // Still starting: `begin` sees `held` is false and cleans up itself.
      if (!active) return;

      const elapsed = (performance.now() - startedAt.current) / 1000;
      if (cancel || elapsed < MIN_SECONDS) {
        active.cancel();
        setPhase("idle");
        if (!cancel) onProblem("too-short");
        return;
      }
      setPhase("stopping");
      try {
        const result = await active.stop();
        setPhase("idle");
        if (result.peak < SILENCE) onProblem("silent");
        else onRecorded(result);
      } catch {
        setPhase("idle");
        onProblem("unsupported");
      }
    },
    [onProblem, onRecorded],
  );

  // The clock, and the hard stop at the limit.
  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => {
      const elapsed = (performance.now() - startedAt.current) / 1000;
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) void end(false);
    }, 200);
    return () => clearInterval(timer);
  }, [phase, end]);

  // Never leave the microphone open behind an unmounted button.
  useEffect(
    () => () => {
      held.current = false;
      recording.current?.cancel();
    },
    [],
  );

  /** Is this event from the pointer that started the press? */
  const pressing = (event: PointerEvent<HTMLButtonElement>) =>
    held.current && origin.current?.pointerId === event.pointerId;

  const bind = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0 || disabled || held.current) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      origin.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
      void begin();
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      if (!pressing(event) || !origin.current) return;
      const dx = event.clientX - origin.current.x;
      const dy = event.clientY - origin.current.y;
      const away = dx < -CANCEL_DISTANCE || Math.hypot(dx, dy) > CANCEL_DISTANCE * 1.5;
      if (away !== armed.current) {
        armed.current = away;
        setCancelArmed(away);
      }
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (pressing(event)) void end(armed.current);
    },
    onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
      if (pressing(event)) void end(true);
    },
    // After a normal release this comes second and finds nothing to do; on its
    // own, the browser took the gesture away — never leave the microphone on.
    onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
      if (pressing(event)) void end(armed.current);
    },
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key === "Escape" && held.current) {
        event.preventDefault();
        void end(true);
      } else if ((event.key === " " || event.key === "Enter") && !event.repeat) {
        event.preventDefault();
        void begin();
      }
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if ((event.key === " " || event.key === "Enter") && held.current) {
        event.preventDefault();
        void end(false);
      }
    },
    onContextMenu(event: { preventDefault: () => void }) {
      // A long press on a phone opens a menu otherwise.
      event.preventDefault();
    },
  };

  return { phase, seconds, level, cancelArmed, bind };
}

/** What takes the place of the text box while the learner talks. */
export function RecordingBar({
  seconds,
  level,
  cancelArmed,
}: {
  seconds: number;
  level: number;
  cancelArmed: boolean;
}) {
  const clock = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  // Speech sits around 0.02–0.3 RMS: a square root spreads it over the bars.
  const loudness = Math.min(1, Math.sqrt(level / 0.25));
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-3 px-4 py-2 text-sm transition-colors ${
        cancelArmed ? "text-slate-400 dark:text-slate-500" : "text-slate-700 dark:text-slate-200"
      }`}
    >
      <span
        aria-hidden
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${cancelArmed ? "bg-slate-300 dark:bg-slate-600" : "animate-pulse bg-rose-500"}`}
      />
      <span className="w-10 shrink-0 font-mono tabular-nums">{clock}</span>
      <span aria-hidden className="flex h-6 shrink-0 items-center gap-[3px]">
        {[0.35, 0.6, 1, 0.75, 0.45].map((weight, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full transition-[height] duration-75 ${cancelArmed ? "bg-slate-300 dark:bg-slate-600" : "bg-rose-400"}`}
            style={{ height: `${Math.max(4, Math.round(24 * loudness * weight))}px` }}
          />
        ))}
      </span>
      <span className="min-w-0 truncate text-xs text-slate-400 dark:text-slate-500">
        {cancelArmed ? "Solte para cancelar" : "Solte para enviar · arraste para cancelar"}
      </span>
    </div>
  );
}
