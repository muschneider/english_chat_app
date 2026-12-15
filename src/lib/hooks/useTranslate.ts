"use client";

import { useCallback, useState } from "react";

/**
 * Translations already made, and the ones on their way, for the whole visit —
 * not per button: the same text opened again, from another bubble or after
 * coming back from the settings, never waits for (or pays for) the model twice.
 *
 * The key is the (text, target) pair, so the same English text can be cached
 * independently for multiple target languages without colliding.
 */
const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();

/**
 * Tiny client-side translation hook used by the chat panels. It calls
 * `/api/translate` for a given English text + target language, caches the
 * result for the rest of the visit, and exposes the loading + error state so
 * the UI can show a spinner / "Try again" affordance.
 */
export function useTranslate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const translate = useCallback(
    async (text: string, targetLang: string): Promise<string | null> => {
      const trimmed = text.trim();
      if (!trimmed) return null;
      const key = `${targetLang}::${trimmed}`;

      const cached = cache.get(key);
      if (cached) return cached;

      setLoading(true);
      setError(null);

      let promise = inflight.get(key);
      if (!promise) {
        promise = (async () => {
          try {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: trimmed, targetLang }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = (await res.json()) as { translation: string };
            cache.set(key, data.translation);
            return data.translation;
          } finally {
            inflight.delete(key);
          }
        })();
        inflight.set(key, promise);
      }

      try {
        return await promise;
      } catch (err) {
        console.error("[useTranslate]", err);
        setError("Não foi possível traduzir agora.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { translate, loading, error };
}
