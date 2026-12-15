import { NextResponse } from "next/server";
import { z } from "zod";
import { canUseApp, getSessionTokenHash } from "@/lib/auth/session";
import { getPersonaLine } from "@/lib/services/conversation";
import { speakPersonaLine, voiceFor } from "@/lib/ai/voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const messageIdSchema = z.string().uuid();

/**
 * GET /api/speech?messageId=… -> one of the persona's replies, said in their
 * voice: raw PCM, streamed while it is synthesized (see `speakPersonaLine`).
 *
 * By message id, never by text: only lines a persona really said, in the
 * learner's own conversations, can be turned into (paid) audio. And a line
 * never changes, so its audio is cached — "Listen" a second time plays from
 * the browser's cache.
 */
export async function GET(request: Request) {
  const tokenHash = await getSessionTokenHash();
  if (!tokenHash) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const messageId = messageIdSchema.safeParse(new URL(request.url).searchParams.get("messageId"));
  if (!messageId.success) {
    return NextResponse.json({ error: "Invalid message id." }, { status: 400 });
  }

  const { user, line } = await getPersonaLine(messageId.data, tokenHash);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!canUseApp(user)) {
    return NextResponse.json({ error: "Account not approved." }, { status: 403 });
  }
  if (!line) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }

  try {
    const speech = await speakPersonaLine(line.text, voiceFor(line.persona));
    return new Response(speech.audio, {
      headers: {
        "Content-Type": speech.contentType,
        "Cache-Control": "private, max-age=604800",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("[api/speech GET]", error);
    return NextResponse.json({ error: "Could not make the audio." }, { status: 502 });
  }
}
