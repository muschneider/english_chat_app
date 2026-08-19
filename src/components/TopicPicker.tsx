"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CUSTOM_TOPIC_MAX,
  TOPIC_CONTEXT_MAX,
  TOPICS,
  type NewConversationTopic,
} from "@/lib/topics";

interface Props {
  /** Start a new conversation. No argument means "random / surprise me". */
  onStart: (topic?: NewConversationTopic) => void;
  disabled?: boolean;
}

/**
 * The "New conversation" control. Opens a centered modal so the learner can
 * start a fresh chat on a random subject (default), on any topic from the
 * curated list, or on a subject of their own — with optional context about it,
 * for when what they need to practice is a specific situation in their life.
 *
 * The modal is rendered through a portal on document.body so it escapes the
 * header's stacking/`backdrop-filter` context (which would otherwise trap and
 * clip the overlay behind the chat).
 */
export function TopicPicker({ onStart, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  // The custom-subject form, collapsed until the learner asks for it.
  const [writing, setWriting] = useState(false);
  const [subject, setSubject] = useState("");
  const [context, setContext] = useState("");
  const subjectRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  // Lock body scroll and close on Escape while the modal is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Focus the subject field as soon as the form unfolds.
  useEffect(() => {
    if (writing) subjectRef.current?.focus();
  }, [writing]);

  const choose = (topic?: NewConversationTopic) => {
    setOpen(false);
    onStart(topic);
  };

  const canSubmitCustom = subject.trim().length > 0;

  const startCustom = () => {
    if (!canSubmitCustom) return;
    // Only clear on an actual start: closing the modal by accident should never
    // throw away something the learner just typed.
    setWriting(false);
    setSubject("");
    setContext("");
    choose({
      customTopic: subject,
      ...(context.trim() ? { topicContext: context } : {}),
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        suppressHydrationWarning
        title="Nova conversa"
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        + Nova
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Escolher assunto da conversa"
          >
            {/* Backdrop */}
            <button
              type="button"
              aria-label="Fechar"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />

            {/* Card */}
            <div className="animate-bubble-in relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    Nova conversa
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Sobre o que você quer conversar?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                  </svg>
                </button>
              </div>

              <button
                type="button"
                onClick={() => choose(undefined)}
                className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 px-3 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-brand-600 hover:to-brand-800"
              >
                <span aria-hidden className="text-base">🎲</span>
                Surpreenda-me (assunto aleatório)
              </button>

              {/* Own subject: collapsed to a single button until asked for, so
                  the topic grid stays the fast path. */}
              {!writing ? (
                <button
                  type="button"
                  onClick={() => setWriting(true)}
                  className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-brand-600 dark:hover:bg-brand-950/40 dark:hover:text-brand-300"
                >
                  <span aria-hidden className="text-base">✏️</span>
                  Escrever meu assunto
                </button>
              ) : (
                <div className="mb-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3 dark:border-brand-800 dark:bg-brand-950/30">
                  <label
                    htmlFor="custom-topic-subject"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Assunto
                  </label>
                  <input
                    id="custom-topic-subject"
                    ref={subjectRef}
                    type="text"
                    value={subject}
                    maxLength={CUSTOM_TOPIC_MAX}
                    onChange={(e) => setSubject(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        startCustom();
                      }
                    }}
                    placeholder="Ex.: reunião de review com o cliente"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-600 dark:focus:ring-brand-900"
                  />

                  <label
                    htmlFor="custom-topic-context"
                    className="mt-3 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Contexto{" "}
                    <span className="font-normal text-slate-400 dark:text-slate-500">
                      (opcional)
                    </span>
                  </label>
                  <textarea
                    id="custom-topic-context"
                    value={context}
                    rows={3}
                    maxLength={TOPIC_CONTEXT_MAX}
                    onChange={(e) => setContext(e.target.value)}
                    placeholder="Ex.: é amanhã de manhã, vou apresentar os números do trimestre e preciso justificar um atraso na entrega."
                    className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-600 dark:focus:ring-brand-900"
                  />
                  <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    Pode escrever em português. O tutor usa isso para puxar
                    assunto — e continua conversando só em inglês.
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startCustom}
                      disabled={!canSubmitCustom}
                      className="flex-1 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-brand-600 hover:to-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Começar conversa
                    </button>
                    <button
                      type="button"
                      onClick={() => setWriting(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <div className="grid max-h-[42vh] grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-3">
                {TOPICS.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => choose({ topic: t.slug })}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-brand-700 dark:hover:bg-brand-950/40"
                  >
                    <span aria-hidden className="text-base">{t.emoji}</span>
                    <span className="truncate">{t.pt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
