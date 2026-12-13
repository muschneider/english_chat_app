import { NextResponse } from "next/server";
import { z } from "zod";
import { advanceConversationStream } from "@/lib/services/conversation";
import { getCurrentUser } from "@/lib/auth/session";
import { DAYPARTS, WEEKDAYS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  message: z.string().trim().min(1).max(4000),
  /** The learner's LOCAL time of day, computed on the client. */
  daypart: z.enum(DAYPARTS).optional(),
  /** The learner's LOCAL weekday, computed on the client. */
  weekday: z.enum(WEEKDAYS).optional(),
  /** They said it into the microphone: `message` is a transcript. */
  spoken: z.boolean().optional(),
});

/**
 * POST /api/chat -> the learner said something. Streams the persona's reply as
 * NDJSON, then the correction and the suggestions (see lib/ai/chat-stream.ts).
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (user.role !== "admin" && user.status !== "approved") {
    return NextResponse.json(
      { error: "Account not approved." },
      { status: 403 },
    );
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  try {
    const stream = await advanceConversationStream({ ...parsed, userId: user.id });
    if (!stream) {
      return NextResponse.json(
        { error: "Session not found or empty message." },
        { status: 404 },
      );
    }
    return stream;
  } catch (error) {
    console.error("[api/chat POST]", error);
    return NextResponse.json(
      { error: "Could not get a reply. Please try again." },
      { status: 500 },
    );
  }
}
