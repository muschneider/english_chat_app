"use client";

import { useState } from "react";
import type { Suggestions } from "@/lib/ai/schema";

const OPTIONS = [
  { key: "answer", letter: "A", label: "Possible answer" },
  { key: "another", letter: "B", label: "Another possible answer" },
  { key: "question", letter: "C", label: "Ask something back" },
] as const satisfies readonly { key: keyof Suggestions; letter: string; label: string }[];

/**
 * Three ideas for the learner's next message, all about what the person just
 * said: a possible answer, a different one with an opinion or an experience,
 * and a question to ask back.
 *
 * Ideas, not instructions — the learner can always write their own. They are
 * plain text on purpose, not buttons that fill the input: typing the sentence
 * yourself is the practice.
 *
 * Open on the newest reply only; older ones answer something the conversation
 * has moved past. A card the learner toggled stays the way they left it.
 */
export function SuggestionsCard({
  suggestions,
  defaultOpen = false,
}: {
  suggestions: Suggestions;
  defaultOpen?: boolean;
}) {
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? defaultOpen;

  const options = OPTIONS.filter((o) => suggestions[o.key].trim());
  if (options.length === 0) return null;

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-brand-200/80 bg-brand-50/40 dark:border-brand-800/50 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={() => setToggled(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-brand-100/50 dark:hover:bg-slate-800/50"
      >
        <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
          <span
            aria-hidden
            className="grid h-5 w-5 place-items-center rounded-full bg-brand-500/15 text-[11px] dark:bg-brand-400/15"
          >
            💬
          </span>
          Ways to continue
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
        <ul className="space-y-3 border-t border-brand-200/60 px-4 pb-4 pt-3.5 dark:border-brand-800/50">
          {options.map((o) => (
            <li key={o.key} className="flex gap-3">
              <span
                aria-hidden
                className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white dark:bg-brand-500"
              >
                {o.letter}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Option {o.letter} — {o.label}
                </p>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">
                  {suggestions[o.key]}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
