import type { CEFRLevel, Feedback } from "@/lib/ai/schema";
import { explainsInNativeLanguage } from "@/lib/ai/schema";
import { TranslatableText } from "./TranslatableText";

/**
 * The FEEDBACK panel: what they got wrong in their last message, and the rule
 * behind it.
 *
 * Deliberately holds ONLY the corrective half of `feedback`. The rewarding half
 * — the natural version and the encouragement — lives in its own card
 * (`NativeVersionCard`), because the two answer different questions ("what did
 * I break?" vs "how would a native say this?") and stacking them in one box
 * made the second read as a footnote to the first.
 *
 * The grammar tip renders HERE rather than in the Helpful Toolkit: it is a
 * generalisation of the corrections above it, so it is useless — and often
 * confusing — detached from them. The model returns it as `feedback.grammarTip`
 * and only when there is something to correct.
 */
export function FeedbackCard({
  feedback,
  level,
  nativeLanguage,
}: {
  feedback: Feedback;
  /**
   * The level these panels were GENERATED at (`payload.level`, pinned by the
   * service layer), not the learner's level right now. It decides whether the
   * explanations below are already written in `nativeLanguage`.
   */
  level: CEFRLevel;
  nativeLanguage: string;
}) {
  const hasCorrections = feedback.corrections.length > 0;
  const grammarTip = feedback.grammarTip;
  if (!hasCorrections && !grammarTip) return null;

  // At A1/A2 the model already wrote the explanations in the learner's own
  // language, so offering to translate them into that same language is noise.
  const alreadyTranslated = explainsInNativeLanguage(level);

  return (
    <div className="ml-11 max-w-[85%] rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
        <span
          aria-hidden
          className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300"
        >
          <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M16.7 5.3a1 1 0 010 1.4l-7.8 7.8a1 1 0 01-1.4 0l-3.8-3.8a1 1 0 011.4-1.4l3.1 3.1 7.1-7.1a1 1 0 011.4 0z"
              clipRule="evenodd"
            />
          </svg>
        </span>
        Feedback
      </p>

      {hasCorrections && (
        <ul className="divide-y divide-emerald-200/50 dark:divide-emerald-900/40">
          {feedback.corrections.map((c, i) => (
            <li key={i} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-medium text-rose-500 line-through decoration-rose-400/50 dark:text-rose-300">
                  {c.original}
                </span>
                <span className="text-slate-400 dark:text-slate-500" aria-hidden>
                  →
                </span>
                <span className="rounded-md bg-emerald-100/70 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-100">
                  {c.corrected}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {c.explanation}
              </p>
              {!alreadyTranslated && (
                <TranslatableText
                  text={c.explanation}
                  targetLang={nativeLanguage}
                  tone="emerald"
                  label="explicação"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {grammarTip && (
        <div
          className={`rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-100 ${
            hasCorrections ? "mt-3" : ""
          }`}
        >
          <p>
            <span className="font-semibold">💡 Grammar tip: </span>
            {grammarTip}
          </p>
          {!alreadyTranslated && (
            <TranslatableText
              text={grammarTip}
              targetLang={nativeLanguage}
              tone="amber"
              label="dica"
            />
          )}
        </div>
      )}
    </div>
  );
}
