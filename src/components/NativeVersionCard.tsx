import type { Feedback } from "@/lib/ai/schema";
import { TranslatableText } from "./TranslatableText";

/**
 * The LIKE A NATIVE panel: how a native speaker would have said the learner's
 * whole idea, plus the one thing they got right.
 *
 * Split out of `FeedbackCard` on purpose. Both halves come from the same
 * `feedback` object, but they are read for opposite reasons — one is a list of
 * what to stop doing, this one is a model to copy — and when they shared a box
 * the native version read as an appendix to the corrections instead of as the
 * takeaway.
 *
 * It survives on its own: `nativeVersion` is null whenever the learner already
 * sounded natural, which is exactly when the encouragement is the whole point
 * of the card. The heading is therefore tied to the version, not to the card.
 */
export function NativeVersionCard({
  feedback,
  nativeLanguage,
}: {
  feedback: Feedback;
  nativeLanguage: string;
}) {
  const { nativeVersion, encouragement } = feedback;
  if (!nativeVersion && !encouragement) return null;

  return (
    <div className="ml-11 max-w-[85%] rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
      {nativeVersion && (
        <>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            🗣️ Like a native
          </p>
          <p className="mt-1 text-sm italic text-slate-700 dark:text-slate-200">
            {nativeVersion}
          </p>
        </>
      )}

      {encouragement && (
        <div
          className={
            nativeVersion
              ? "mt-3 border-t border-emerald-200/60 pt-3 dark:border-emerald-900/50"
              : ""
          }
        >
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
            {encouragement}
          </p>
          <TranslatableText
            text={encouragement}
            targetLang={nativeLanguage}
            tone="emerald"
            label="feedback"
          />
        </div>
      )}
    </div>
  );
}
