import type { Theme } from "@/lib/db/schema";

/**
 * The theme cookie mirrors the user's stored preference so the root layout can
 * render the correct light/dark classes on the very first byte (no flash),
 * even on unauthenticated pages.
 *
 * Client-safe: the theme toggle writes it in the browser. The server reads and
 * writes it through lib/theme.ts.
 */
export const THEME_COOKIE = "theme";

export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function normalizeTheme(value: string | undefined | null): Theme {
  return value === "dark" ? "dark" : "light";
}

/** In the browser: the theme the pages render with from now on. */
export function writeThemeCookie(theme: Theme): void {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
}
