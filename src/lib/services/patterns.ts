import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { detectedPatterns } from "@/lib/db/schema";
import type { DetectedPattern, PatternDrill } from "@/lib/ai/schema";

/**
 * The learner's permanent record of "I noticed a pattern".
 *
 * Every alert the tutor raises is written here the moment it is shown, scoped
 * to the USER rather than the conversation, so it stays reviewable long after
 * the chat that produced it is gone (see the table comment in db/schema.ts).
 */

/** How many alerts the review screen loads. Years of practice, comfortably. */
const HISTORY_LIMIT = 200;

/** One past alert, shaped for the client (Date → ISO string). */
export interface PatternHistoryEntry {
  id: string;
  errorType: string;
  message: string;
  /** Raw as stored — the UI normalizes it (drills have changed shape once). */
  drills: PatternDrill[];
  createdAt: string;
}

/**
 * Store one detected pattern.
 *
 * Deliberately never throws. By the time this runs the learner has already
 * read the tutor's reply and the turn is already persisted; failing to file a
 * copy for later review is not worth breaking the conversation over.
 */
export async function recordDetectedPattern(args: {
  userId: string;
  sessionId: string;
  messageId: string;
  pattern: NonNullable<DetectedPattern>;
}): Promise<void> {
  const { userId, sessionId, messageId, pattern } = args;

  const message = pattern.message?.trim();
  if (!message) return;

  try {
    await db.insert(detectedPatterns).values({
      userId,
      sessionId,
      messageId,
      errorType: (pattern.errorType || "other").slice(0, 64),
      message,
      drills: pattern.drills ?? [],
    });
  } catch (error) {
    console.error("[patterns] could not record detected pattern", error);
  }
}

/** Every alert this learner has ever received, newest first. */
export async function listDetectedPatterns(
  userId: string,
): Promise<PatternHistoryEntry[]> {
  const rows = await db
    .select()
    .from(detectedPatterns)
    .where(eq(detectedPatterns.userId, userId))
    .orderBy(desc(detectedPatterns.createdAt))
    .limit(HISTORY_LIMIT);

  return rows.map((row) => ({
    id: row.id,
    errorType: row.errorType,
    message: row.message,
    drills: Array.isArray(row.drills) ? row.drills : [],
    createdAt: row.createdAt.toISOString(),
  }));
}
