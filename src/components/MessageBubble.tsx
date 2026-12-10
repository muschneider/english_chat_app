"use client";

import { useCallback, useState } from "react";
import type { ClientMessage } from "@/lib/services/conversation";
import { FeedbackCard } from "./FeedbackCard";
import { SuggestionsCard } from "./SuggestionsCard";
import { TranslatableText } from "./TranslatableText";

function SpeakButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  }, [text, speaking]);

  return (
    <button
      type="button"
      onClick={speak}
      aria-label={speaking ? "Stop audio" : "Listen to this message"}
      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-brand-600 dark:text-slate-500 dark:hover:text-brand-400"
    >
      <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <path d="M10 3.75a.75.75 0 00-1.264-.546L5.203 6.5H3.167A1.167 1.167 0 002 7.667v4.666A1.167 1.167 0 003.167 13.5h2.036l3.533 3.296A.75.75 0 0010 16.25V3.75z" />
        <path d="M13.5 6.5a.75.75 0 011.06 0 5 5 0 010 7.07.75.75 0 11-1.06-1.06 3.5 3.5 0 000-4.95.75.75 0 010-1.06z" />
      </svg>
      {speaking ? "Stop" : "Listen"}
    </button>
  );
}

/**
 * One message. A reply from the persona comes with its panels: the correction
 * of the learner's message above it — it's about what came just before — and
 * the ideas for answering it below.
 */
export function MessageBubble({
  message,
  isLatestReply,
  avatar,
  personaName,
  nativeLanguage,
}: {
  message: ClientMessage;
  /** The newest reply: the only one whose suggestions start open. */
  isLatestReply: boolean;
  /** The persona's initial once they've said their name, "?" before. */
  avatar: string;
  /** Null until they've said it. */
  personaName: string | null;
  nativeLanguage: string;
}) {
  if (message.role === "user") {
    return (
      <div className="animate-bubble-in flex justify-end">
        <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-2.5 text-white shadow-sm">
          <p className="whitespace-pre-wrap break-words leading-relaxed">
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  const payload = message.payload;
  // Still streaming in: half a sentence is nothing to translate or read aloud.
  const settled = !message.id.startsWith("temp-");

  return (
    <div className="animate-bubble-in space-y-2">
      {payload?.feedback && (
        <FeedbackCard
          feedback={payload.feedback}
          sentence={payload.learnerMessage}
          level={payload.level}
          nativeLanguage={nativeLanguage}
        />
      )}

      <div className="flex items-start gap-3">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-sm"
          title={personaName ?? undefined}
        >
          {avatar}
        </div>
        <div className="min-w-0 flex-1">
          <div className="inline-block max-w-full rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-slate-800 shadow-sm ring-1 ring-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          </div>
          {settled && (
            <>
              <div className="mt-1">
                <TranslatableText
                  text={message.content}
                  targetLang={nativeLanguage}
                  tone="sky"
                  label="tradução"
                />
              </div>
              <div className="mt-1">
                <SpeakButton text={message.content} />
              </div>
            </>
          )}

          {payload?.suggestions && (
            <SuggestionsCard suggestions={payload.suggestions} defaultOpen={isLatestReply} />
          )}
        </div>
      </div>
    </div>
  );
}
