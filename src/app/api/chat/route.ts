import { NextResponse } from "next/server";
import { z } from "zod";
import { loadTurn, streamTurn } from "@/lib/services/conversation";
import { canUseApp, getSessionTokenHash } from "@/lib/auth/session";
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
  const tokenHash = await getSessionTokenHash();
  if (!tokenHash) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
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
    // Who is asking comes back with the conversation, in one round-trip:
    // the persona starts answering that much sooner.
    const { user, inputs } = await loadTurn(parsed.sessionId, tokenHash);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    if (!canUseApp(user)) {
      return NextResponse.json(
        { error: "Account not approved." },
        { status: 403 },
      );
    }
    if (!inputs) {
      return NextResponse.json(
        { error: "Session not found." },
        { status: 404 },
      );
    }
    return streamTurn(inputs, parsed);
  } catch (error) {
    console.error("[api/chat POST]", error);
    return NextResponse.json(
      { error: "Could not get a reply. Please try again." },
      { status: 500 },
    );
  }
}
