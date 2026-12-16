"use client";

import { useState, type ReactNode } from "react";
import type { Feedback, Mistake } from "@/lib/ai/schema";
import { explainsInNativeLanguage, type CEFRLevel } from "@/lib/levels";
import { TranslatableText } from "./TranslatableText";

/**
 * The correction of what the learner just wrote, in the order they asked for:
 * their sentence exactly as they wrote it, the corrected version, and the
 * explanation of each mistake. When there's nothing to fix it says so — with a
 * more natural way to put it, when there's one worth knowing.
 *
 * Every mistake is listed, not just the "important" ones: the learner asked
 * never to have one skipped, even when the message was understandable.
 *
 * Starts minimized, down to its title. When there's something to fix, the
 * title carries an alert icon.
 */
export function FeedbackCard({
  feedback,
  sentence,
  spoken = false,
  level,
  nativeLanguage,
}: {
  feedback: Feedback;
  /** The learner's message, verbatim — what this card is about. */
  sentence: string;
  /** They said it rather than wrote it: `sentence` is what was heard. */
  spoken?: boolean;
  /**
   * The level the correction was WRITTEN at (`payload.level`), not the
   * learner's level right now. It decides whether the explanations below are
   * already in `nativeLanguage`.
   */
  level: CEFRLevel;
  nativeLanguage: string;
}) {
  if (feedback.mistakes.length === 0) {
    return (
      <Card
        tone="emerald"
        icon={
          <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-current/10 text-[11px]">
            ✓
          </span>
        }
        title={spoken ? "What you said is correct" : "Your sentence is correct"}
      >
        <p className="whitespace-pre-wrap break-words text-sm italic text-slate-700 dark:text-slate-200">
          {sentence}
        </p>
        {feedback.naturalAlternative && (
          <div className="border-t border-emerald-200/60 pt-3 dark:border-zinc-700">
            <Label>More natural</Label>
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
              {feedback.naturalAlternative}
            </p>
          </div>
        )}
      </Card>
    );
  }

  const corrected = feedback.corrected?.trim() || applyMistakes(sentence, feedback.mistakes);
  // At A1/A2 the explanations are already in the learner's own language, so
  // offering to translate them into that same language is noise.
  const alreadyTranslated = explainsInNativeLanguage(level);

  return (
    <Card tone="amber" icon={<AlertIcon />} title="Correction">
      <div>
        <Label>{spoken ? "What you said" : "Your sentence"}</Label>
        <p className="whitespace-pre-wrap break-words text-sm italic text-slate-600 dark:text-slate-300">
          {sentence}
        </p>
      </div>

      <div>
        <Label>Corrected version</Label>
        <p className="whitespace-pre-wrap break-words rounded-lg bg-emerald-50/80 px-3 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200/70 dark:bg-emerald-400/10 dark:text-emerald-100 dark:ring-emerald-400/30">
          {corrected}
        </p>
      </div>

      <div>
        <Label>Explanation</Label>
        <ul className="divide-y divide-amber-200/50 dark:divide-zinc-700">
          {feedback.mistakes.map((m, i) => (
            <li key={i} className="py-2.5 first:pt-1 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-medium text-rose-500 line-through decoration-rose-400/50 dark:text-rose-300">
                  {m.original}
                </span>
                <span className="text-slate-400 dark:text-slate-500" aria-hidden>
                  →
                </span>
                <span className="rounded-md bg-emerald-100/70 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-100">
                  {m.corrected}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {m.explanation}
              </p>
              {!alreadyTranslated && (
                <TranslatableText
                  text={m.explanation}
                  targetLang={nativeLanguage}
                  tone="amber"
                  label="explicação"
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

const TONES = {
  emerald: {
    card: "border-emerald-200/80 bg-emerald-50/50",
    header: "hover:bg-emerald-100/50",
    title: "text-emerald-700 dark:text-emerald-300",
    body: "border-emerald-200/60",
  },
  amber: {
    card: "border-amber-200/80 bg-amber-50/40",
    header: "hover:bg-amber-100/50",
    title: "text-amber-700 dark:text-amber-300",
    body: "border-amber-200/60",
  },
} as const;

/** The card itself: only its title until the learner opens it. */
function Card({
  tone,
  icon,
  title,
  children,
}: {
  tone: keyof typeof TONES;
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const classes = TONES[tone];

  return (
    <div
      className={`ml-11 max-w-[85%] overflow-hidden rounded-2xl border dark:border-zinc-700 dark:bg-zinc-800 ${classes.card}`}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition dark:hover:bg-zinc-700/40 ${classes.header}`}
      >
        <span className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${classes.title}`}>
          {icon}
          {title}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 opacity-70 transition-transform ${classes.title} ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div className={`space-y-3 border-t px-4 pb-4 pt-3.5 dark:border-zinc-700 ${classes.body}`}>
          {children}
        </div>
      )}
    </div>
  );
}

function AlertIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0 text-amber-500 dark:text-amber-400"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {children}
    </p>
  );
}

/**
 * The corrected message, rebuilt from the individual fixes — for the rare turn
 * where the model listed the mistakes but left the whole version out. Every
 * `original` is a literal piece of the message, so plain replacement works.
 */
function applyMistakes(sentence: string, mistakes: Mistake[]): string {
  return mistakes.reduce(
    (text, m) => (m.original && text.includes(m.original) ? text.replace(m.original, m.corrected) : text),
    sentence,
  );
}
