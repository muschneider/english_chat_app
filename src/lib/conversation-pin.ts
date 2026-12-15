/**
 * Which conversation this device has open: the one /app shows when it is
 * opened again. Each device keeps its own across reloads, while a device that
 * has none picks up the learner's most recently active conversation.
 *
 * A cookie, not localStorage, so that the server can read it and send the page
 * with the conversation already in it — instead of the browser asking for the
 * conversation only once the page has loaded. It only says which one: whose it
 * is, is checked on the server every time.
 *
 * Client-safe: no server imports.
 */
export const CONVERSATION_COOKIE = "conversation";

/** Where the pin lived before it was a cookie. Read once, then dropped. */
const LEGACY_STORAGE_KEY = "english-tutor-session-id";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The conversation id in the cookie's `value`, when it is one. */
export function parsePinnedConversation(value: string | null | undefined): string | null {
  return value && UUID.test(value) ? value : null;
}

/** In the browser: remember that this device has `sessionId` open. */
export function pinConversation(sessionId: string): void {
  document.cookie = `${CONVERSATION_COOKIE}=${sessionId}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** In the browser: the conversation this device has open, when it has one. */
export function readPinnedConversation(): string | null {
  const match = new RegExp(`(?:^|;\\s*)${CONVERSATION_COOKIE}=([^;]*)`).exec(document.cookie);
  return parsePinnedConversation(match?.[1]);
}

/**
 * In the browser: the conversation this device pinned before the pin was a
 * cookie, if it still has one — removed as it's read, so it's only ever
 * consulted once.
 */
export function takeLegacyPin(): string | null {
  try {
    const pinned = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (pinned !== null) localStorage.removeItem(LEGACY_STORAGE_KEY);
    return parsePinnedConversation(pinned);
  } catch {
    // Storage blocked: there's nothing to carry over.
    return null;
  }
}
