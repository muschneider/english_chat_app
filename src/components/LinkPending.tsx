"use client";

import type { ReactNode } from "react";
import { useLinkStatus } from "next/link";

/**
 * Inside a <Link>: its content, pulsing while the page it opens is on its way
 * — and only once the wait is long enough to notice (globals.css), as after a
 * cold start. Usually the page is there first.
 *
 * Instead of a loading.tsx: measured, these pages render in about one
 * round-trip to the database, while React keeps a loading screen up for at
 * least 300 ms once it has shown one — so a loading screen made every
 * navigation slower, not faster.
 */
export function LinkPending({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  const classes = [className, pending && "link-pending"].filter(Boolean).join(" ");
  return <span className={classes || undefined}>{children}</span>;
}
