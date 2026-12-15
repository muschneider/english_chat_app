import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, type SQLWrapper } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, authSessions } from "@/lib/db/schema";
import type { UserRow } from "@/lib/db/schema";

const SESSION_COOKIE = "session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Issue a new server session for `userId` and set the HttpOnly cookie. */
export async function createUserSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(authSessions).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Delete the current session (DB row + cookie), if any. */
export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(authSessions).where(eq(authSessions.tokenHash, hashToken(token)));
    jar.delete(SESSION_COOKIE);
  }
}

/** The hash of the session cookie this request carries, as stored — null without one. */
export async function getSessionTokenHash(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

/**
 * The lookup behind `getCurrentUser`, as a query of its own.
 *
 * Neon's HTTP driver pays a round-trip to the database for every `await`. A
 * request that needs the user AND data of theirs sends this in one
 * `db.batch()` with its own queries — each scoped with `sessionUserId` —
 * instead of waiting for the user before asking for anything else.
 */
export function currentUserQuery(tokenHash: string) {
  return db
    .select({ user: users })
    .from(authSessions)
    .innerJoin(users, eq(users.id, authSessions.userId))
    .where(and(eq(authSessions.tokenHash, tokenHash), gt(authSessions.expiresAt, new Date())))
    .limit(1);
}

/**
 * The id of the user `tokenHash` logs in, as a subquery, for the queries
 * batched with `currentUserQuery`. It is NULL — and matches no row — when the
 * token logs no one in, so those queries never return anyone else's data,
 * even before the user has been checked.
 */
export function sessionUserId(tokenHash: string): SQLWrapper {
  return db
    .select({ id: authSessions.userId })
    .from(authSessions)
    .where(and(eq(authSessions.tokenHash, tokenHash), gt(authSessions.expiresAt, new Date())));
}

/** May `user` use the conversations? Approved learners, and the admin. */
export function canUseApp(user: UserRow): boolean {
  return user.role === "admin" || user.status === "approved";
}

/** Resolve the currently logged-in user from the session cookie, or null. */
export async function getCurrentUser(): Promise<UserRow | null> {
  const tokenHash = await getSessionTokenHash();
  if (!tokenHash) return null;
  const [row] = await currentUserQuery(tokenHash);
  return row?.user ?? null;
}

/** `user`, when someone is logged in; otherwise off to /login. */
export function userOrRedirect(user: UserRow | null | undefined): UserRow {
  if (!user) redirect("/login");
  return user;
}

/** `user`, when logged in AND approved; otherwise off to /login or /pending. */
export function approvedUserOrRedirect(user: UserRow | null | undefined): UserRow {
  if (!user) redirect("/login");
  if (!canUseApp(user)) redirect("/pending");
  return user;
}

/** Require a logged-in user in a Server Component/action; redirect otherwise. */
export async function requireUser(): Promise<UserRow> {
  return userOrRedirect(await getCurrentUser());
}

/** Require a logged-in AND approved user; route unapproved users to /pending. */
export async function requireApprovedUser(): Promise<UserRow> {
  return approvedUserOrRedirect(await getCurrentUser());
}

/** Require an admin; non-admins are sent to the app, guests to login. */
export async function requireAdmin(): Promise<UserRow> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/app");
  return user;
}
