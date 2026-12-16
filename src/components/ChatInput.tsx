"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Recording } from "@/lib/voice/recorder";
import { RecordingBar, TALK_PROBLEMS, usePushToTalk, type TalkProblem } from "./PushToTalk";

interface Props {
  onSend: (text: string) => void;
  /** They held the microphone button and said something. */
  onVoice: (recording: Recording) => void;
  /** They pressed the microphone button. */
  onTalkStart: () => void;
  /**
   * Nothing new can be sent or said yet: a turn is under way, or the
   * conversation is still being loaded again. The box stays open meanwhile —
   * they can write their next message, and one sent early goes out as soon
   * as it can.
   */
  busy: boolean;
}

/**
 * The text box, and the round button next to it: a microphone to hold while
 * talking when the box is empty, the send button once something is typed.
 */
export function ChatInput({ onSend, onVoice, onTalkStart, busy }: Props) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  /** They sent while `busy`: it goes out as soon as it can. */
  const [queued, setQueued] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const onProblem = useCallback((problem: TalkProblem) => setNotice(TALK_PROBLEMS[problem]), []);
  const onStart = useCallback(() => {
    setNotice(null);
    onTalkStart();
  }, [onTalkStart]);
  const talk = usePushToTalk({ disabled: busy, onStart, onRecorded: onVoice, onProblem });
  const recording = talk.phase === "recording" || talk.phase === "stopping";
  const typing = text.trim().length > 0;

  // A notice is about what just happened: it goes away on its own.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Auto-grow the textarea.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text, recording]);

  const submit = () => {
    const value = text.trim();
    // While busy, it waits in the box.
    setQueued(busy && value !== "");
    if (!value || busy) return;
    onSend(value);
    setText("");
  };

  // What it waited for is over: it goes now, as the box reads by then.
  useEffect(() => {
    if (queued && !busy) submit();
  }, [queued, busy]);

  return (
    <div className="relative px-3 pb-2.5 sm:px-5">
      {notice && (
        // Over the chat, not above the input: the talk button must never move
        // under a finger that's about to press it.
        <p
          role="alert"
          className="absolute inset-x-3 bottom-full mx-auto mb-2 max-w-3xl rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 shadow-sm sm:inset-x-5 dark:border-amber-900/60 dark:bg-amber-950/90 dark:text-amber-200"
        >
          {notice}
        </p>
      )}
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <div
          className={`flex min-w-0 flex-1 items-end rounded-2xl border bg-white shadow-sm dark:bg-zinc-800 ${
            recording
              ? "border-rose-300 dark:border-rose-800"
              : "border-slate-300 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100 dark:border-zinc-700 dark:focus-within:border-brand-500 dark:focus-within:ring-brand-900/60"
          }`}
        >
          {recording ? (
            <RecordingBar seconds={talk.seconds} level={talk.level} cancelArmed={talk.cancelArmed} />
          ) : (
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={1}
              placeholder="Type your message in English…"
              aria-label="Your message in English"
              className="max-h-40 min-h-[2.75rem] flex-1 resize-none bg-transparent px-4 py-2.5 text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          )}
        </div>

        {typing && !recording ? (
          <button
            type="button"
            onClick={submit}
            aria-label={queued ? "Sends as soon as the reply is checked" : "Send message"}
            title={queued ? "Sends as soon as the reply is checked" : undefined}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 ${
              busy && !queued ? "opacity-60" : ""
            }`}
          >
            {queued ? (
              <span
                aria-hidden
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path d="M3.4 2.6a1 1 0 00-1.34 1.24l1.85 5.16H11a1 1 0 010 2H3.91l-1.85 5.16a1 1 0 001.34 1.24l14-7a1 1 0 000-1.8l-14-7z" />
              </svg>
            )}
          </button>
        ) : (
          <button
            type="button"
            {...talk.bind}
            disabled={busy}
            aria-label="Segure para falar"
            aria-pressed={recording}
            title="Segure para falar · solte para enviar"
            style={{ WebkitTouchCallout: "none" }}
            className={`grid h-11 w-11 shrink-0 touch-none select-none place-items-center rounded-full text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
              recording
                ? talk.cancelArmed
                  ? "scale-110 bg-slate-400 dark:bg-slate-600"
                  : "animate-rec scale-110 bg-rose-500"
                : "bg-brand-600 hover:bg-brand-700"
            }`}
          >
            {talk.phase === "starting" ? (
              <span
                aria-hidden
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <MicIcon className="h-5 w-5" />
            )}
          </button>
        )}
      </div>
      {/*
       * What the round button does right now, so it changes with it. Nothing
       * while they talk — the box says it then — and no keys on a touch
       * screen. Always the same height: the box must not jump.
       */}
      <p className="mx-auto mt-1.5 flex h-4 max-w-3xl items-center justify-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
        {recording ? null : typing ? (
          <span className="pointer-coarse:hidden">
            <Key>Enter</Key> to send · <Key>Shift</Key> + <Key>Enter</Key> for a new line
          </span>
        ) : (
          <>
            Hold <MicIcon className="h-3 w-3" /> to talk
          </>
        )}
      </p>
    </div>
  );
}

function MicIcon({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10 2a2.5 2.5 0 00-2.5 2.5v5a2.5 2.5 0 005 0v-5A2.5 2.5 0 0010 2z" />
      <path d="M5.5 9.5a.75.75 0 00-1.5 0 6 6 0 005.25 5.954V17H8a.75.75 0 000 1.5h4a.75.75 0 000-1.5h-1.25v-1.546A6 6 0 0016 9.5a.75.75 0 00-1.5 0 4.5 4.5 0 01-9 0z" />
    </svg>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-slate-300 bg-white px-1 py-px font-sans text-[10px] font-semibold leading-none text-slate-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-400">
      {children}
    </kbd>
  );
}
