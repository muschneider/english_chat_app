"use client";

import { useMemo, useState } from "react";
import { normalizeDrills } from "@/lib/ai/patterns";

const LETTERS = ["A", "B", "C", "D", "E"];

/**
 * The "Quick practice" block of a pattern alert.
 *
 * The learner answers by tapping, and is corrected on the spot: the right
 * option lights up green, a wrong pick goes red, and the one-line reason
 * appears underneath. Grading happens here in the browser — the answer already
 * travelled down with the message, so there is nothing to ask the server and
 * no latency between the tap and the correction.
 *
 * Drills that predate multiple choice (plain strings) and any the model wrote
 * badly are rendered as plain reading prompts by `normalizeDrills`, exactly as
 * the old panel did.
 */
export function PatternDrills({ drills }: { drills: unknown }) {
  const items = useMemo(() => normalizeDrills(drills), [drills]);
  // drill index → the option index the learner picked.
  const [picked, setPicked] = useState<Record<number, number>>({});

  if (items.length === 0) return null;

  return (
    <div className="mt-2.5">
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
        Quick practice
      </p>
      <ul className="space-y-1.5">
        {items.map((drill, i) => {
          const choice = picked[i];
          const answered = choice !== undefined;

          return (
            <li
              key={i}
              className="rounded-lg bg-white/70 px-2.5 py-2 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-slate-900/50 dark:text-amber-100 dark:ring-amber-900/60"
            >
              <p className="leading-relaxed">{drill.question}</p>

              {drill.kind === "quiz" && (
                <>
                  <div className="mt-2 flex flex-col gap-1">
                    {drill.options.map((option, o) => {
                      const isAnswer = o === drill.answerIndex;
                      const isPick = choice === o;

                      let style =
                        "border-amber-200 bg-white text-amber-900 hover:border-amber-400 hover:bg-amber-50 dark:border-amber-900/60 dark:bg-slate-900 dark:text-amber-100 dark:hover:border-amber-600 dark:hover:bg-amber-950/40";
                      let marker = LETTERS[o] ?? "•";

                      if (answered && isAnswer) {
                        style =
                          "border-emerald-400 bg-emerald-50 font-semibold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200";
                        marker = "✓";
                      } else if (answered && isPick) {
                        style =
                          "border-rose-400 bg-rose-50 text-rose-700 line-through decoration-rose-400/60 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200";
                        marker = "✗";
                      } else if (answered) {
                        style =
                          "border-transparent bg-white/40 text-amber-900/40 dark:bg-slate-900/40 dark:text-amber-100/40";
                      }

                      return (
                        <button
                          key={o}
                          type="button"
                          disabled={answered}
                          onClick={() => setPicked((prev) => ({ ...prev, [i]: o }))}
                          className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition disabled:cursor-default ${style}`}
                        >
                          <span
                            aria-hidden
                            className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-black/5 text-[11px] font-bold dark:bg-white/10"
                          >
                            {marker}
                          </span>
                          <span className="min-w-0 flex-1">{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div
                      className="mt-2 flex items-start justify-between gap-3"
                      role="status"
                    >
                      <p className="min-w-0 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                        <span
                          className={
                            choice === drill.answerIndex
                              ? "font-semibold text-emerald-700 dark:text-emerald-300"
                              : "font-semibold text-rose-600 dark:text-rose-300"
                          }
                        >
                          {choice === drill.answerIndex
                            ? "That's it."
                            : "Not quite."}
                        </span>{" "}
                        {drill.explanation}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setPicked((prev) => {
                            const next = { ...prev };
                            delete next[i];
                            return next;
                          })
                        }
                        className="shrink-0 text-xs font-semibold text-amber-700 underline-offset-2 transition hover:underline dark:text-amber-400"
                      >
                        Try again
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
