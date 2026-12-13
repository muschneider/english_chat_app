import { NextResponse } from "next/server";
import {
  createSession,
  getLatestSessionForUser,
  getSession,
} from "@/lib/services/conversation";
import { getCurrentUser } from "@/lib/auth/session";
import { contextIdSchema } from "@/lib/auth/validation";
import type { UserRow } from "@/lib/db/schema";
import { isDaypart, isWeekday, type Daypart, type Weekday } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Best-effort read of the learner's local time from the request body, so the
 * new scene happens when they are. Anything unusable simply collapses to
 * `undefined`: a malformed clock can never fail a new conversation.
 *
 * The context is passed on as sent: one that was asked for and can't be used
 * is an error (see POST), never a silent Random.
 */
async function readSessionOptions(
  request: Request,
): Promise<{ daypart?: Daypart; weekday?: Weekday; contextId?: unknown }> {
  try {
    const body = (await request.json()) as {
      daypart?: unknown;
      weekday?: unknown;
      contextId?: unknown;
    };
    return {
      daypart: isDaypart(body?.daypart) ? body.daypart : undefined,
      weekday: isWeekday(body?.weekday) ? body.weekday : undefined,
      contextId: body?.contextId ?? undefined,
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

/**
 * POST /api/session -> a new conversation, with a new person, and no messages
 * yet. With `contextId`, from one of the learner's contexts; without, Random.
 */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const { contextId, ...clock } = await readSessionOptions(request);
  const context = contextIdSchema.optional().safeParse(contextId);
  if (!context.success) {
    return NextResponse.json({ error: "Invalid context id." }, { status: 400 });
  }

  try {
    const created = await createSession(auth.user.id, { ...clock, contextId: context.data });
    if (!created) {
      return NextResponse.json({ error: "Context not found." }, { status: 404 });
    }
    return NextResponse.json({ session: created.session, messages: [] });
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
