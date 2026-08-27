import type { PatternHistoryEntry } from "@/lib/services/patterns";
import { PatternDrills } from "./PatternDrills";

/**
 * Every "I noticed a pattern" the tutor has ever raised, oldest habits and all.
 *
 * Collapsed by default — after a few months this list is long, and the point of
 * it is to browse, spot the mistake you keep making, and redo the practice. The
 * drills are the same interactive component as in the chat, so an alert from
 * six weeks ago is still answerable and still corrects you on the spot.
 *
 * A native <details> does the collapsing: no state, no JavaScript, and it works
 * before hydration.
 */

/** `article_a_an` → `article a an`. Slugs are model-written; just make them readable. */
function humanize(errorType: string): string {
  return errorType.replace(/[_-]+/g, " ").trim() || "pattern";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function PatternHistory({ patterns }: { patterns: PatternHistoryEntry[] }) {
  if (patterns.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/50 px-4 py-6 text-center text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-500">
        Nenhum padrão ainda. O tutor só avisa quando o mesmo tipo de erro se
        repete algumas vezes.
      </p>
    );
  }

  return (
    <ul className="mt-4 space-y-2">
      {patterns.map((pattern) => (
        <li key={pattern.id}>
          <details className="group overflow-hidden rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-3 text-sm font-bold text-amber-800 transition hover:bg-amber-100/60 dark:text-amber-300 dark:hover:bg-amber-900/25 [&::-webkit-details-marker]:hidden">
              <span aria-hidden>🔎</span>
              <span className="truncate">{humanize(pattern.errorType)}</span>
              <span className="ml-auto shrink-0 text-[11px] font-medium uppercase tracking-wide text-amber-600/80 dark:text-amber-400/70">
                {formatDate(pattern.createdAt)}
              </span>
              <svg
                className="h-4 w-4 shrink-0 text-amber-600 transition-transform group-open:rotate-180 dark:text-amber-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden
              >
                <path
                  fillRule="evenodd"
                  d="M5.22 7.22a.75.75 0 011.06 0L10 10.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 8.28a.75.75 0 010-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </summary>

            <div className="border-t border-amber-200/70 px-3.5 pb-3.5 pt-3 dark:border-amber-900/60">
              <p className="text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                {pattern.message}
              </p>
              <PatternDrills drills={pattern.drills} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
