import type { SceneView } from "@/lib/scene";
import { TranslatableText } from "./TranslatableText";

/**
 * Where the conversation happens — and the only thing the learner knows before
 * they speak. Who the other person is, they find out by talking.
 */
export function SceneCard({
  scene,
  nativeLanguage,
  waitingForFirstMessage,
}: {
  scene: SceneView;
  nativeLanguage: string;
  /** Nobody has said anything yet: invite the learner to start. */
  waitingForFirstMessage: boolean;
}) {
  return (
    <div className="animate-bubble-in mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white/80 px-5 py-4 shadow-sm backdrop-blur dark:border-blue-400/20 dark:bg-blue-950/60">
      <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        <span aria-hidden className="text-sm">
          {scene.place.emoji}
        </span>
        {scene.place.label}
      </p>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
        {scene.text}
      </p>
      <div className="mt-2 flex justify-center">
        <TranslatableText text={scene.text} targetLang={nativeLanguage} label="cena" />
      </div>
      {waitingForFirstMessage && (
        <p className="mt-3 text-center text-xs font-medium text-brand-600 dark:text-brand-400">
          You speak first — say something in English to start.
        </p>
      )}
    </div>
  );
}
