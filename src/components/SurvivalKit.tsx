"use client";

import { useState } from "react";
import type { CEFRLevel, Toolkit } from "@/lib/ai/schema";
import { nextLevel } from "@/lib/levels";
import { LEVEL_META } from "@/lib/levelMeta";

/**
 * The HELPFUL TOOLKIT panel: the language the learner needs to ANSWER the
 * question Sam just asked.
 *
 * Everything in here is pre-answer help, and everything in here is English the
 * learner is meant to copy — which is why there is no translate button on this
 * card. The grammar tip used to live here and no longer does: it explains a
 * mistake that has already been made, so it belongs with the corrections, in
 * `FeedbackCard`.
 *
 * From A1 to C1 the mini structures come in a pair: an answer built from the
 * learner's level and a different one built from the level above, each
 * combining several rules — so the next level is something they can see and
 * try, not just a label in the header.
 */
interface Props {
  toolkit: Toolkit;
  miniStructure: string | null;
  nextLevelStructure: string | null;
  modelAnswer: string | null;
  /**
   * The level these panels were GENERATED at (`payload.level`), not the
   * learner's level right now. The two structures are labelled with it and
   * with the level above it.
   */
  level: CEFRLevel;
  defaultOpen?: boolean;
}

function ChipRow({ title, items }: { title: string; items: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {title}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/** One answer template, tagged with the CEFR level it is written at. */
function StructureRow({
  level,
  label,
  text,
  accent = false,
}: {
  level: CEFRLevel;
  label: string;
  text: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span
          className={`rounded-full px-1.5 py-px text-[10px] font-bold ring-1 ${LEVEL_META[level].chip}`}
        >
          {level}
        </span>
        {label}
      </p>
      <p
        className={`whitespace-pre-line rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 dark:bg-slate-800 dark:text-slate-200 ${
          accent
            ? "ring-brand-300 dark:ring-brand-500/60"
            : "ring-slate-200 dark:ring-slate-700"
        }`}
      >
        {text}
      </p>
    </div>
  );
}

export function SurvivalKit({
  toolkit,
  miniStructure,
  nextLevelStructure,
  modelAnswer,
  level,
  defaultOpen = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);

  // Nothing sits above C2, so a template written "one level up" from there has
  // no level to be labelled with and is dropped.
  const above = nextLevel(level);
  const levelUp =
    above && nextLevelStructure ? { level: above, text: nextLevelStructure } : null;

  const hasVerbs = toolkit.usefulVerbs.length > 0;
  const hasExpr = toolkit.usefulExpressions.length > 0;
  const hasConn = toolkit.usefulConnectors.length > 0;
  const hasStructures = Boolean(miniStructure || levelUp);
  const hasAnything =
    hasVerbs || hasExpr || hasConn || hasStructures || modelAnswer;

  if (!hasAnything) return null;

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-brand-200/80 bg-brand-50/40 dark:border-brand-800/50 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-brand-100/50 dark:hover:bg-slate-800/50"
      >
        <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
          <span
            aria-hidden
            className="grid h-5 w-5 place-items-center rounded-full bg-brand-500/15 text-[11px] dark:bg-brand-400/15"
          >
            🧰
          </span>
          Helpful Toolkit
        </span>
        <svg
          className={`h-4 w-4 text-brand-500 transition-transform dark:text-brand-400 ${open ? "rotate-180" : ""}`}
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
        <div className="space-y-3.5 border-t border-brand-200/60 px-4 pb-4 pt-3.5 dark:border-brand-800/50">
          <ChipRow title="Useful verbs" items={toolkit.usefulVerbs} />
          <ChipRow title="Useful expressions" items={toolkit.usefulExpressions} />
          <ChipRow title="Useful connectors" items={toolkit.usefulConnectors} />

          {hasStructures && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                ✨ {miniStructure && levelUp ? "Mini structures" : "Mini structure"}
              </p>
              <div className="space-y-2.5">
                {miniStructure && (
                  <StructureRow level={level} label="Your level" text={miniStructure} />
                )}
                {levelUp && (
                  <StructureRow
                    level={levelUp.level}
                    label="Next level"
                    text={levelUp.text}
                    accent
                  />
                )}
              </div>
            </div>
          )}

          {modelAnswer && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Suggested answer
              </p>
              <p className="rounded-lg bg-emerald-50/70 px-3 py-2 text-sm italic text-emerald-900 ring-1 ring-emerald-200/70 dark:bg-emerald-950/30 dark:text-emerald-100 dark:ring-emerald-800/50">
                &ldquo;{modelAnswer}&rdquo;
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
