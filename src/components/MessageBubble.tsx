"use client";

import { memo } from "react";
import type { ClientMessage } from "@/lib/services/conversation";
import type { SceneView } from "@/lib/scene";
import { personaVoice, usePersonaVoice } from "@/lib/voice/player";
import { FeedbackCard } from "./FeedbackCard";
import { SuggestionsCard } from "./SuggestionsCard";
import { TranslatableText } from "./TranslatableText";

/** The persona's own voice saying this line (the same one that answers out loud). */
function SpeakButton({
  messageId,
  text,
  gender,
}: {
  messageId: string;
  text: string;
  gender?: SceneView["gender"];
}) {
  const voice = usePersonaVoice();
  const loading = voice.loadingId === messageId;
  const speaking = voice.speakingId === messageId;

  const toggle = () => {
    if (loading || speaking) {
      personaVoice.stop();
      return;
    }
    // The click is what allows the audio to play.
    personaVoice.unlock();
    void personaVoice.play(messageId, text, gender);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={loading || speaking ? "Stop audio" : "Listen to this message"}
      className={`mt-1 inline-flex items-center gap-1 text-xs font-medium transition hover:text-brand-600 dark:hover:text-brand-400 ${
        speaking ? "text-brand-600 dark:text-brand-400" : "text-slate-400 dark:text-slate-500"
      }`}
    >
      {speaking ? (
        <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
          {[0, 0.2, 0.4].map((delay) => (
            <span
              key={delay}
              className="typing-dot h-full w-[3px] rounded-full bg-current"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </span>
      ) : loading ? (
        <span
          aria-hidden
          className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500 dark:border-slate-700"
        />
      ) : (
        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path d="M10 3.75a.75.75 0 00-1.264-.546L5.203 6.5H3.167A1.167 1.167 0 002 7.667v4.666A1.167 1.167 0 003.167 13.5h2.036l3.533 3.296A.75.75 0 0010 16.25V3.75z" />
          <path d="M13.5 6.5a.75.75 0 011.06 0 5 5 0 010 7.07.75.75 0 11-1.06-1.06 3.5 3.5 0 000-4.95.75.75 0 010-1.06z" />
        </svg>
      )}
      {speaking || loading ? "Stop" : "Listen"}
    </button>
  );
}

/**
 * One message. A reply from the persona comes with its panels: the correction
 * of the learner's message above it — it's about what came just before — and
 * the ideas for answering it below.
 *
 * Memoized: while a reply streams in, the chat re-renders every frame, and
 * only the bubble that is growing has anything new to draw.
 */
export const MessageBubble = memo(function MessageBubble({
  message,
  avatar,
  personaName,
  nativeLanguage,
  spoken = false,
  gender,
}: {
  message: ClientMessage;
  /** The persona's initial once they've said their name, "?" before. */
  avatar: string;
  /** Null until they've said it. */
  personaName: string | null;
  nativeLanguage: string;
  /** A learner message they said into the microphone: its text is a transcript. */
  spoken?: boolean;
  /** The persona's, for the browser's voice if theirs can't be had. Never shown. */
  gender?: SceneView["gender"];
}) {
  if (message.role === "user") {
    return (
      <div className="animate-bubble-in flex justify-end">
        <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-2.5 text-white shadow-sm">
          <p className="whitespace-pre-wrap break-words leading-relaxed">
            {spoken && (
              <svg
                className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-white/70"
                viewBox="0 0 20 20"
                fill="currentColor"
                role="img"
                aria-label="Mensagem falada"
              >
                <title>Você falou esta mensagem</title>
                <path d="M10 2a2.5 2.5 0 00-2.5 2.5v5a2.5 2.5 0 005 0v-5A2.5 2.5 0 0010 2z" />
                <path d="M5.5 9.5a.75.75 0 00-1.5 0 6 6 0 005.25 5.954V17H8a.75.75 0 000 1.5h4a.75.75 0 000-1.5h-1.25v-1.546A6 6 0 0016 9.5a.75.75 0 00-1.5 0 4.5 4.5 0 01-9 0z" />
              </svg>
            )}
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
          spoken={payload.learnerSpoke === true}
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
                <SpeakButton messageId={message.id} text={message.content} gender={gender} />
              </div>
            </>
          )}

          {payload?.suggestions && (
            <SuggestionsCard suggestions={payload.suggestions} />
          )}
        </div>
      </div>
    </div>
  );
});
