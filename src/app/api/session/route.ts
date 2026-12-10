import { NextResponse } from "next/server";
import {
  createSession,
  getLatestSessionForUser,
  getSession,
} from "@/lib/services/conversation";
import { getCurrentUser } from "@/lib/auth/session";
import type { UserRow } from "@/lib/db/schema";
import { isDaypart, isWeekday, type Daypart, type Weekday } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Best-effort read of the learner's local time from the request body, so the
 * new scene happens when they are. Anything unusable simply collapses to
 * `undefined`: a malformed body can never fail a new conversation.
 */
async function readSessionOptions(
  request: Request,
): Promise<{ daypart?: Daypart; weekday?: Weekday }> {
  try {
    const body = (await request.json()) as { daypart?: unknown; weekday?: unknown };
    return {
      daypart: isDaypart(body?.daypart) ? body.daypart : undefined,
      weekday: isWeekday(body?.weekday) ? body.weekday : undefined,
    };
  } catch {
    return {};
  }
}

/** Resolve an authenticated + approved user, or an error response. */
async function requireApiUser(): Promise<
  { user: UserRow } | { response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  }
  if (user.role !== "admin" && user.status !== "approved") {
    return { response: NextResponse.json({ error: "Account not approved." }, { status: 403 }) };
  }
  return { user };
}

/** POST /api/session -> a new conversation, with a new person, and no messages yet. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const options = await readSessionOptions(request);

  try {
    const { session } = await createSession(auth.user.id, options);
    return NextResponse.json({ session, messages: [] });
  } catch (error) {
    console.error("[api/session POST]", error);
    return NextResponse.json(
      { error: "Failed to start a new conversation." },
      { status: 500 },
    );
  }
}

/** GET /api/session?id=... -> load a specific conversation transcript. */
export async function GET(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    // No id: resume the user's most recent conversation. This is what makes
    // the chat follow the learner across devices (computer, phone, tablet):
    // on a fresh device with no localStorage, we still pick up where they
    // left off instead of starting a brand-new conversation.
    const result = id
      ? await getSession(id, auth.user.id)
      : await getLatestSessionForUser(auth.user.id);
    if (!result) {
      return NextResponse.json(
        { error: id ? "Session not found." : "No session yet." },
        { status: 404 },
      );
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("[api/session GET]", error);
    return NextResponse.json(
      { error: "Failed to load the conversation." },
      { status: 500 },
    );
  }
}
