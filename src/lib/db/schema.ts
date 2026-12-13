import {
  pgTable,
  uuid,
  text,
  varchar,
  integer,
  timestamp,
  jsonb,
  index,
  unique,
} from "drizzle-orm/pg-core";
import type { PersonaTurn, CEFRLevel } from "@/lib/ai/schema";
import type { Persona } from "@/lib/ai/persona";
import { DEFAULT_LANGUAGE } from "@/lib/languages";

export type UserRole = "admin" | "user";
export type UserStatus = "pending" | "approved" | "rejected";
export type Theme = "light" | "dark";
/**
 * ISO 639-1 (with optional region) code for the learner's native language.
 * Used by the in-app translator so the learner can ask for translations of the
 * tutor's words, the feedback and the grammar tip in their own language.
 */
export type NativeLanguage = string;

/** Buckets used to organize durable facts the tutor remembers about a learner. */
export type MemoryCategory =
  | "personal"
  | "family"
  | "work"
  | "education"
  | "preferences"
  | "goals"
  | "health"
  | "other";

/**
 * Application users. Self-registration creates a `pending` account that an
 * admin must approve before it can use the tutor. The chosen UI `theme` is
 * stored per user so the preference follows them across devices.
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 16 }).$type<UserRole>().default("user").notNull(),
  status: varchar("status", { length: 16 })
    .$type<UserStatus>()
    .default("pending")
    .notNull(),
  // CEFR level chosen at registration and editable in settings. It is THE
  // level: every turn of every conversation is written at it, and nothing
  // changes it except the learner.
  englishLevel: varchar("english_level", { length: 4 })
    .$type<CEFRLevel>()
    .default("A2")
    .notNull(),
  // The learner's native language (ISO code). Chosen at registration and
  // editable in settings. Drives the on-demand "translate to my language"
  // button on the tutor response, the feedback and the grammar tip.
  nativeLanguage: varchar("native_language", { length: 8 })
    .$type<NativeLanguage>()
    .default(DEFAULT_LANGUAGE)
    .notNull(),
  theme: varchar("theme", { length: 8 }).$type<Theme>().default("light").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Server-side auth sessions. The browser cookie holds an opaque random token;
 * only its SHA-256 hash lives here, so a database leak never exposes a usable
 * session token.
 */
export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("auth_sessions_user_idx").on(table.userId)],
);

/**
 * A conversation: one learner, one made-up person, one place where they met.
 *
 * Several columns below are LEGACY — nothing reads or writes them since random
 * personas replaced the fixed tutor, the topic picker and the adaptive level.
 * They stay declared so that dropping them, and the data in them, is a
 * deliberate migration of its own rather than something `drizzle-kit
 * generate` slips into the next unrelated one.
 */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    // The meeting place's label ("Cafeteria"). Nothing displays it yet.
    title: text("title").default("New conversation").notNull(),
    // The learner's level when the conversation started. Informational: every
    // turn uses the level in their settings (`users.english_level`).
    currentLevel: varchar("current_level", { length: 4 })
      .$type<CEFRLevel>()
      .default("A2")
      .notNull(),
    // The person the learner is talking to, invented when the conversation
    // started (see lib/ai/persona.ts) and fixed for its whole life — it is what
    // keeps them the same person from the first message to the last. Null only
    // on conversations from before random personas, which are never resumed.
    persona: jsonb("persona").$type<Persona | null>(),
    // LEGACY: the topic picker's subject (a slug), a typed subject, and the
    // context the learner gave about it.
    topic: varchar("topic", { length: 32 }),
    customTopic: text("custom_topic"),
    topicContext: text("topic_context"),
    // LEGACY: the adaptive level's error score, evidence counter and
    // assessment cadence.
    recentErrorScore: integer("recent_error_score").default(0).notNull(),
    levelDrift: integer("level_drift").default(0).notNull(),
    turnsSinceAssessment: integer("turns_since_assessment").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId, table.updatedAt)],
);

/**
 * Durable facts about a learner (name of their spouse, job, city, kids, goals,
 * likes…), picked up from what they say. Scoped to the USER (not a session) so
 * they carry across conversations.
 *
 * The personas never see them — each one has just met the learner. They feed
 * the suggestions, so a suggested answer is something the learner could really
 * say about their own life. `key` is a stable slug so a changed fact overwrites
 * the old value.
 */
export const userMemories = pgTable(
  "user_memories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    key: varchar("key", { length: 64 }).notNull(),
    fact: text("fact").notNull(),
    category: varchar("category", { length: 16 })
      .$type<MemoryCategory>()
      .default("personal")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("user_memories_user_key_unique").on(table.userId, table.key),
    index("user_memories_user_idx").on(table.userId, table.updatedAt),
  ],
);

/**
 * Conversations the learner set up themselves, in /settings (lib/contexts.ts):
 * who the other person is, where they are and what's going on, written like a
 * prompt. "+ Nova" offers them next to Random.
 *
 * A conversation started from one copies the prompt into its persona
 * (`sessions.persona.brief`) instead of pointing here, so editing or deleting
 * a context never changes a conversation that already started.
 */
export const conversationContexts = pgTable(
  "conversation_contexts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    // Shown in the "+ Nova" menu, and where a place's label goes in the chat.
    name: text("name").notNull(),
    prompt: text("prompt").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("conversation_contexts_user_idx").on(table.userId, table.createdAt)],
);

/**
 * Every message exchanged. User messages store plain text in `content`. The
 * persona's messages (role "teacher", a name from before personas) ALSO store
 * the panels around them — correction and suggestions — in `payload`.
 */
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .references(() => sessions.id, { onDelete: "cascade" })
      .notNull(),
    role: varchar("role", { length: 12 }).$type<"teacher" | "user">().notNull(),
    content: text("content").notNull(),
    // The persona's turn (null for user messages). Rows from legacy
    // conversations hold an older shape; those conversations are never loaded.
    payload: jsonb("payload").$type<PersonaTurn | null>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("messages_session_idx").on(table.sessionId, table.createdAt)],
);

/**
 * LEGACY: how many times each kind of error came up in a conversation, fed
 * back to the old panels prompt. Nothing reads or writes it any more; it stays
 * declared for the same reason as the legacy columns on `sessions`.
 */
export const errorPatterns = pgTable(
  "error_patterns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .references(() => sessions.id, { onDelete: "cascade" })
      .notNull(),
    errorType: varchar("error_type", { length: 64 }).notNull(),
    label: text("label").notNull(),
    count: integer("count").default(1).notNull(),
    // Only ever written by the removed "I noticed a pattern" drill.
    drilledAt: timestamp("drilled_at", { withTimezone: true }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("error_patterns_session_idx").on(table.sessionId, table.errorType)],
);

/**
 * Every alert the removed "I noticed a pattern" feature ever raised.
 *
 * Nothing reads or writes it any more. It stays declared so that dropping it,
 * and the data in it, is a deliberate migration of its own rather than
 * something `drizzle-kit generate` slips into the next unrelated one.
 *
 * `session_id` / `message_id` are plain uuid columns rather than foreign keys,
 * so `TRUNCATE ... CASCADE` (see scripts/reset-conversations.ts) never reaches
 * this table.
 */
export const detectedPatterns = pgTable(
  "detected_patterns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    // Provenance only — intentionally NOT foreign keys (see above).
    sessionId: uuid("session_id"),
    messageId: uuid("message_id"),
    errorType: varchar("error_type", { length: 64 }).notNull(),
    /** The tutor's explanation, as it was shown in the chat. */
    message: text("message").notNull(),
    /** The multiple-choice practice questions that came with it. */
    drills: jsonb("drills").$type<unknown[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("detected_patterns_user_idx").on(table.userId, table.createdAt)],
);

/**
 * One-time tokens used by the "forgot password" flow. The user receives an
 * email with a link containing the raw token; only its SHA-256 hash lives here
 * (same pattern as `authSessions.tokenHash`). A token is valid for 1 hour and
 * becomes invalid the moment it is consumed (`usedAt` is set).
 */
export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    // Best-effort audit: where the request came from. Optional.
    requestIp: varchar("request_ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("password_reset_tokens_user_idx").on(table.userId),
    index("password_reset_tokens_expires_idx").on(table.expiresAt),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type AuthSessionRow = typeof authSessions.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type ErrorPatternRow = typeof errorPatterns.$inferSelect;
export type DetectedPatternRow = typeof detectedPatterns.$inferSelect;
export type UserMemoryRow = typeof userMemories.$inferSelect;
export type ConversationContextRow = typeof conversationContexts.$inferSelect;
export type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect;
