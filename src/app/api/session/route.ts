import { NextResponse } from "next/server";
import {
  createSession,
  getLatestSessionForUser,
  getSession,
} from "@/lib/services/conversation";
import { getCurrentUser } from "@/lib/auth/session";
import type { UserRow } from "@/lib/db/schema";
import {
  isTopicSlug,
  sanitizeCustomTopic,
  sanitizeTopicContext,
} from "@/lib/topics";
import { isDaypart, isWeekday, type Daypart, type Weekday } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Best-effort read of the optional new-session options from the request body:
 * the subject of the conversation (a curated slug, or one the learner typed
 * along with some context) and their local part of the day. The body can only
 * be consumed once, so everything is parsed together.
 *
 * The free-text fields are trimmed and length-capped here rather than trusted;
 * anything unusable simply collapses to `undefined` and the service falls back
 * to a slug, so a malformed body can never fail a new conversation.
 */
async function readSessionOptions(request: Request): Promise<{
  topic?: string;
  customTopic?: string;
  topicContext?: string;
  daypart?: Daypart;
  weekday?: Weekday;
}> {
  try {
    const body = (await request.json()) as {
      topic?: unknown;
      customTopic?: unknown;
      topicContext?: unknown;
      daypart?: unknown;
      weekday?: unknown;
    };
    return {
      topic: isTopicSlug(body?.topic) ? body.topic : undefined,
      customTopic: sanitizeCustomTopic(body?.customTopic),
      topicContext: sanitizeTopicContext(body?.topicContext),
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

/** POST /api/session -> create a new conversation and get the opening turn. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const options = await readSessionOptions(request);

  try {
    const { session, message } = await createSession(auth.user.id, options);
    return NextResponse.json({
      session: {
        id: session.id,
        title: session.title,
        currentLevel: session.currentLevel,
        topic: session.topic,
      },
      message,
    });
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
    // left off instead of starting a brand-new session.
    if (!id) {
      const result = await getLatestSessionForUser(auth.user.id);
      if (!result) {
        return NextResponse.json({ error: "No session yet." }, { status: 404 });
      }
      return NextResponse.json({
        session: {
          id: result.session.id,
          title: result.session.title,
          currentLevel: result.session.currentLevel,
          topic: result.session.topic,
        },
        messages: result.messages,
      });
    }

    const result = await getSession(id, auth.user.id);
    if (!result) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }
    return NextResponse.json({
      session: {
        id: result.session.id,
        title: result.session.title,
        currentLevel: result.session.currentLevel,
        topic: result.session.topic,
      },
      messages: result.messages,
    });
  } catch (error) {
    console.error("[api/session GET]", error);
    return NextResponse.json(
      { error: "Failed to load the conversation." },
      { status: 500 },
    );
  }
}
