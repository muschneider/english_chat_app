import type { ReactNode } from "react";
import type { CEFRLevel, Feedback, Mistake } from "@/lib/ai/schema";
import { explainsInNativeLanguage } from "@/lib/ai/schema";
import { TranslatableText } from "./TranslatableText";

/**
 * The correction of what the learner just wrote, in the order they asked for:
 * their sentence exactly as they wrote it, the corrected version, and the
 * explanation of each mistake. When there's nothing to fix it says so — with a
 * more natural way to put it, when there's one worth knowing.
 *
 * Every mistake is listed, not just the "important" ones: the learner asked
 * never to have one skipped, even when the message was understandable.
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
      <div className="ml-11 max-w-[85%] rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
        <CardTitle className="text-emerald-700 dark:text-emerald-300" icon="✓">
          {spoken ? "What you said is correct" : "Your sentence is correct"}
        </CardTitle>
        <p className="whitespace-pre-wrap break-words text-sm italic text-slate-700 dark:text-slate-200">
          {sentence}
        </p>
        {feedback.naturalAlternative && (
          <div className="mt-3 border-t border-emerald-200/60 pt-3 dark:border-emerald-900/50">
            <Label>More natural</Label>
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
              {feedback.naturalAlternative}
            </p>
          </div>
        )}
      </div>
    );
  }

  const corrected = feedback.corrected?.trim() || applyMistakes(sentence, feedback.mistakes);
  // At A1/A2 the explanations are already in the learner's own language, so
  // offering to translate them into that same language is noise.
  const alreadyTranslated = explainsInNativeLanguage(level);

  return (
    <div className="ml-11 max-w-[85%] space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
      <CardTitle className="text-amber-700 dark:text-amber-300" icon="✎">
        Correction
      </CardTitle>

      <div>
        <Label>{spoken ? "What you said" : "Your sentence"}</Label>
        <p className="whitespace-pre-wrap break-words text-sm italic text-slate-600 dark:text-slate-300">
          {sentence}
        </p>
      </div>

      <div>
        <Label>Corrected version</Label>
        <p className="whitespace-pre-wrap break-words rounded-lg bg-emerald-50/80 px-3 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-800/50">
          {corrected}
        </p>
      </div>

      <div>
        <Label>Explanation</Label>
        <ul className="divide-y divide-amber-200/50 dark:divide-amber-900/40">
          {feedback.mistakes.map((m, i) => (
            <li key={i} className="py-2.5 first:pt-1 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-medium text-rose-500 line-through decoration-rose-400/50 dark:text-rose-300">
                  {m.original}
                </span>
                <span className="text-slate-400 dark:text-slate-500" aria-hidden>
                  →
                </span>
                <span className="rounded-md bg-emerald-100/70 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-100">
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
    </div>
  );
}

function CardTitle({
  icon,
  className,
  children,
}: {
  icon: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <p
      className={`mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${className}`}
    >
      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-current/10 text-[11px]">
        {icon}
      </span>
      {children}
    </p>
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
