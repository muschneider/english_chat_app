import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { transcribeLearner } from "@/lib/ai/voice";
import { getLanguage } from "@/lib/languages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * 16 kHz mono 16-bit WAV is 32 KB a second, so this is a little over the
 * minute the microphone button records at most (lib/voice/recorder.ts) — and
 * well under Vercel's 4.5 MB limit on a request.
 */
const MAX_BYTES = 2.5 * 1024 * 1024;

/** RIFF/WAVE: what the recorder sends, and what the model is told it gets. */
function isWav(bytes: Uint8Array): boolean {
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  return bytes.length > 44 && tag(0) === "RIFF" && tag(8) === "WAVE";
}

function field(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 2000) : null;
}

/**
 * POST /api/transcribe -> what the learner said into the microphone, as text
 * (`{ text }`, empty when there were no words in it).
 *
 * multipart/form-data: `audio`, the WAV; and the context that lets the model
 * hear an accented word right — `replyingTo`, the persona's newest line, or
 * `scene`, before they've said anything.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (user.role !== "admin" && user.status !== "approved") {
    return NextResponse.json({ error: "Account not approved." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "No audio." }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return NextResponse.json({ error: "Recording too long." }, { status: 413 });
  }
  const wav = new Uint8Array(await audio.arrayBuffer());
  if (!isWav(wav)) {
    return NextResponse.json({ error: "Unsupported audio format." }, { status: 415 });
  }

  try {
    const text = await transcribeLearner(wav, {
      level: user.englishLevel,
      nativeLanguage: getLanguage(user.nativeLanguage).label,
      replyingTo: field(form, "replyingTo"),
      scene: field(form, "scene"),
    });
    return NextResponse.json({ text });
  } catch (error) {
    console.error("[api/transcribe POST]", error);
    return NextResponse.json(
      { error: "Could not transcribe the recording." },
      { status: 502 },
    );
  }
}
