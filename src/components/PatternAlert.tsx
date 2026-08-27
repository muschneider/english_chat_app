import type { DetectedPattern } from "@/lib/ai/schema";
import { PatternDrills } from "./PatternDrills";

export function PatternAlert({ pattern }: { pattern: NonNullable<DetectedPattern> }) {
  return (
    <div className="ml-11 max-w-[85%] rounded-2xl border border-amber-300 bg-amber-50 p-3.5 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/40">
      <p className="flex items-center gap-1.5 text-sm font-bold text-amber-800 dark:text-amber-300">
        <span aria-hidden>🔎</span> I noticed a pattern
      </p>
      <p className="mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
        {pattern.message}
      </p>
      <PatternDrills drills={pattern.drills} />
    </div>
  );
}
