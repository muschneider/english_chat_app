import { cookies } from "next/headers";
import type { Theme } from "@/lib/db/schema";
import { THEME_COOKIE, THEME_COOKIE_MAX_AGE, normalizeTheme } from "./theme-cookie";

/** The theme cookie (lib/theme-cookie.ts), on the server. */
export async function getThemeCookie(): Promise<Theme> {
  const jar = await cookies();
  return normalizeTheme(jar.get(THEME_COOKIE)?.value);
}

export async function setThemeCookie(theme: Theme): Promise<void> {
  const jar = await cookies();
  jar.set(THEME_COOKIE, theme, {
    httpOnly: false, // not sensitive; harmless if read client-side
    sameSite: "lax",
    path: "/",
    maxAge: THEME_COOKIE_MAX_AGE,
  });
}
