"use client";

import { useCallback, useState } from "react";
import type { CEFRLevel, Feedback, Toolkit } from "@/lib/ai/schema";
import type { ClientMessage } from "@/lib/services/conversation";
import { SurvivalKit } from "./SurvivalKit";
import { FeedbackCard } from "./FeedbackCard";
import { NativeVersionCard } from "./NativeVersionCard";
import { PatternAlert } from "./PatternAlert";
import { AssessmentCard } from "./AssessmentCard";
import { TranslatableText } from "./TranslatableText";
import { TUTOR_PERSONA } from "@/lib/ai/persona";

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
 * Read the grammar tip from wherever this particular turn happens to keep it.
 *
 * It moved from `toolkit.grammarTip` to `feedback.grammarTip` when it stopped
 * being pre-answer advice and became a follow-up to a correction. But
 * `messages.payload` is a jsonb column with a compile-time `$type<TeacherTurn>`
 * cast and no runtime validation, so every row ever written keeps the shape it
 * was written with — turns from before the move still carry the tip on the
 * toolkit, where nothing looks for it any more.
 *
 * Reading both keys costs three lines and keeps old conversations intact; a
 * backfill would mean a migration over the whole message table for a field that
 * only affects scroll-back. Safe to delete once old sessions stop mattering.
 */
function withLegacyGrammarTip(feedback: Feedback, toolkit: Toolkit): Feedback {
  if (feedback.grammarTip) return feedback;
  const legacy = (toolkit as { grammarTip?: string | null }).grammarTip;
  return legacy ? { ...feedback, grammarTip: legacy } : feedback;
}

export function MessageBubble({
  message,
  isLatestTeacher,
  sessionId = null,
  currentLevel,
  onLevelAccepted,
  nativeLanguage,
}: {
  message: ClientMessage;
  isLatestTeacher: boolean;
  sessionId?: string | null;
  currentLevel?: CEFRLevel;
  onLevelAccepted?: (level: CEFRLevel) => void;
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
  const feedback = payload?.feedback
    ? withLegacyGrammarTip(payload.feedback, payload.toolkit)
    : null;

  return (
    <div className="animate-bubble-in space-y-2">
      {feedback && payload && (
        <FeedbackCard
          feedback={feedback}
          level={payload.level}
          nativeLanguage={nativeLanguage}
        />
      )}
      {feedback && (
        <NativeVersionCard feedback={feedback} nativeLanguage={nativeLanguage} />
      )}
      {payload?.detectedPattern && (
        <PatternAlert pattern={payload.detectedPattern} />
      )}
      {payload?.assessment && (
        <AssessmentCard
          assessment={payload.assessment}
          currentLevel={currentLevel ?? payload.assessment.estimatedLevel}
          sessionId={sessionId}
          onLevelAccepted={onLevelAccepted}
        />
      )}

      <div className="flex items-start gap-3">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-sm"
          title={TUTOR_PERSONA.name}
        >
          {TUTOR_PERSONA.initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="inline-block max-w-full rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-slate-800 shadow-sm ring-1 ring-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          </div>
          <div className="mt-1">
            <TranslatableText
              text={message.content}
              targetLang={nativeLanguage}
              tone="sky"
              label="tutor"
            />
          </div>
          <div className="mt-1">
            <SpeakButton text={message.content} />
          </div>

          {payload && (
            <SurvivalKit
              toolkit={payload.toolkit}
              miniStructure={payload.miniStructure}
              // Absent, not null, on turns saved before the field existed.
              nextLevelStructure={payload.nextLevelStructure ?? null}
              modelAnswer={payload.modelAnswer}
              level={payload.level}
              defaultOpen={isLatestTeacher}
            />
          )}
        </div>
      </div>
    </div>
  );
}
