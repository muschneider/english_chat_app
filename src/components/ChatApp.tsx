"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CEFRLevel } from "@/lib/ai/schema";
import type { ClientMessage, ClientSession } from "@/lib/services/conversation";
import { mentionsName, type SceneView } from "@/lib/scene";
import type { AppUser } from "@/lib/auth/types";
import type { ContextOption } from "@/lib/contexts";
import { logoutAction } from "@/lib/auth/actions";
import { currentDaypart, currentWeekday } from "@/lib/time";
import { readChatStream } from "@/lib/ai/chat-stream";
import { personaVoice } from "@/lib/voice/player";
import type { Recording } from "@/lib/voice/recorder";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";
import { ChatInput } from "./ChatInput";
import { LevelBadge } from "./LevelBadge";
import { ThemeToggle } from "./ThemeToggle";
import { SceneCard } from "./SceneCard";
import { NewConversationMenu } from "./NewConversationMenu";

const STORAGE_KEY = "english-tutor-session-id";

/** `requestNewSession` asked for a context that no longer exists. */
const CONTEXT_NOT_FOUND = "context-not-found";

interface SessionPayload {
  session: ClientSession;
  messages: ClientMessage[];
}

/**
 * Where a turn is: turning what they said into text (a spoken turn only),
 * waiting for the first word of the reply, watching it stream in, or waiting
 * for the correction and the suggestions that go around it.
 */
type Phase = "idle" | "transcribing" | "waiting" | "streaming" | "reviewing";

export function ChatApp({
  user,
  contexts,
}: {
  user: AppUser;
  /** The conversations the learner set up in settings, for "+ Nova". */
  contexts: ContextOption[];
}) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [scene, setScene] = useState<SceneView | null>(null);
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [level, setLevel] = useState<CEFRLevel>(user.englishLevel);
  const [booting, setBooting] = useState(true);
  const [creating, setCreating] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  /** Learner messages said into the microphone in this visit (older ones: see `spoken`). */
  const [spokenIds, setSpokenIds] = useState<ReadonlySet<string>>(new Set());

  const bottomRef = useRef<HTMLDivElement>(null);
  const booted = useRef(false);

  // Leaving the chat silences the persona.
  useEffect(() => () => personaVoice.stop(), []);

  const sending = phase !== "idle";
  const loading = booting || creating;

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, phase, scrollToBottom]);

  const openSession = useCallback((data: SessionPayload) => {
    localStorage.setItem(STORAGE_KEY, data.session.id);
    setSessionId(data.session.id);
    setScene(data.session.scene);
    setMessages(data.messages);
  }, []);

  /** A new conversation: from one of the learner's contexts, or Random without one. */
  const requestNewSession = useCallback(async (contextId?: string): Promise<SessionPayload> => {
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ daypart: currentDaypart(), weekday: currentWeekday(), contextId }),
    });
    if (contextId && res.status === 404) throw new Error(CONTEXT_NOT_FOUND);
    if (!res.ok) throw new Error("failed to create session");
    return res.json();
  }, []);

  // Boot: resume a conversation, or start one.
  //
  // The conversation is tied to the USER, not to the device:
  //  1. If this device has a pinned conversation in localStorage, use it (fast
  //     path — keeps the device's "active" chat stable across reloads).
  //  2. Otherwise, ask the server for the user's most recent conversation —
  //     which is what makes the chat follow the learner across devices.
  //  3. Only when there is none do we start a new one, with a new person.
  useEffect(() => {
    // Strict Mode runs effects twice in development, and a second boot would
    // invent a second person for nothing.
    if (booted.current) return;
    booted.current = true;

    async function boot() {
      const pinned = localStorage.getItem(STORAGE_KEY);
      if (pinned) {
        const res = await fetch(`/api/session?id=${encodeURIComponent(pinned)}`);
        if (res.ok) return openSession(await res.json());
        // Gone, someone else's, or from before random personas — drop it.
        localStorage.removeItem(STORAGE_KEY);
      }

      const latest = await fetch("/api/session");
      if (latest.ok) return openSession(await latest.json());

      setCreating(true);
      openSession(await requestNewSession());
    }

    boot()
      .catch(() => setError("Could not load the conversation. Check your connection and refresh."))
      .finally(() => {
        setBooting(false);
        setCreating(false);
      });
  }, [openSession, requestNewSession]);

  // The current conversation stays on screen until the new one is ready, so a
  // failure leaves the learner where they were instead of on an empty page.
  const handleNewConversation = async (contextId: string | null) => {
    if (sending || loading) return;
    personaVoice.stop();
    setError(null);
    setCreating(true);
    try {
      openSession(await requestNewSession(contextId ?? undefined));
    } catch (failure) {
      setError(
        failure instanceof Error && failure.message === CONTEXT_NOT_FOUND
          ? "Esse contexto não existe mais. Atualize a página para ver os seus contextos."
          : "Could not start a new conversation. Please try again.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSend = (text: string) => {
    if (!sessionId || sending) return;
    setError(null);
    void runTurn(sessionId, text, false);
  };

  /** They held the button and talked: what they said becomes their message. */
  const handleVoice = async (recording: Recording) => {
    if (!sessionId || sending) return;
    setError(null);
    setPhase("transcribing");

    // What the transcriber needs to hear an accented word right: the line
    // they're answering — or, before anyone has spoken, the scene.
    const form = new FormData();
    form.append("audio", recording.wav, "voice.wav");
    const lastReply = messages.findLast((m) => m.role === "teacher");
    if (lastReply) form.append("replyingTo", lastReply.content);
    else if (scene) form.append("scene", scene.text);

    let text: string;
    try {
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      if (!res.ok) throw new Error(`transcribe HTTP ${res.status}`);
      text = ((await res.json()) as { text: string }).text.trim();
    } catch {
      setPhase("idle");
      setError("Não consegui entender o áudio agora. Tente de novo.");
      return;
    }
    if (!text) {
      setPhase("idle");
      setError("Não ouvi nenhuma palavra nessa gravação. Tente de novo, falando perto do microfone.");
      return;
    }
    await runTurn(sessionId, text, true);
  };

  /** Pressing the talk button cuts the persona off, like it would in person. */
  const handleTalkStart = useCallback(() => {
    personaVoice.stop();
    setError(null);
  }, []);

  /**
   * One turn: their message out, the reply streamed back. A spoken turn is
   * answered aloud as well, as soon as the reply is complete.
   */
  const runTurn = async (sessionId: string, text: string, spoken: boolean) => {
    const optimistic: ClientMessage = {
      id: `temp-user-${Date.now()}`,
      role: "user",
      content: text,
      payload: null,
      createdAt: new Date().toISOString(),
    };
    // The reply bubble only appears with its first word; until then the typing
    // indicator stands in for it. `reviewing` swaps it for the persisted reply
    // (the id its voice is asked for by), and `done` for the final one, with
    // its correction and suggestions.
    const tempReplyId = `temp-reply-${Date.now()}`;
    setMessages((prev) => [...prev, optimistic]);
    if (spoken) setSpokenIds((prev) => new Set(prev).add(optimistic.id));
    setPhase("waiting");

    let finished = false;
    let replied = false;
    let failure: string | null = null;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: text,
          daypart: currentDaypart(),
          weekday: currentWeekday(),
          ...(spoken ? { spoken: true } : {}),
        }),
      });
      if (!res.ok) throw new Error("chat failed");

      await readChatStream(res, (msg) => {
        switch (msg.type) {
          case "userMessage":
            // Swap the optimistic bubble for the persisted one (real id + createdAt).
            setMessages((prev) =>
              prev.map((m) => (m.id === optimistic.id ? msg.userMessage : m)),
            );
            if (spoken) setSpokenIds((prev) => new Set(prev).add(msg.userMessage.id));
            break;
          case "partial": {
            const content = msg.partial.conversation;
            if (!content) break;
            setPhase("streaming");
            setMessages((prev) =>
              prev.some((m) => m.id === tempReplyId)
                ? prev.map((m) => (m.id === tempReplyId ? { ...m, content } : m))
                : [
                    ...prev,
                    {
                      id: tempReplyId,
                      role: "teacher",
                      content,
                      payload: null,
                      createdAt: new Date().toISOString(),
                    },
                  ],
            );
            break;
          }
          case "reviewing": {
            const reply = msg.teacherMessage;
            replied = true;
            setPhase("reviewing");
            setMessages((prev) =>
              prev.some((m) => m.id === tempReplyId)
                ? prev.map((m) => (m.id === tempReplyId ? reply : m))
                : [...prev, reply],
            );
            // Talked to, they're answered aloud — while the panels are written.
            if (spoken) void personaVoice.play(reply.id, reply.content);
            break;
          }
          case "done": {
            finished = true;
            const reply = msg.teacherMessage;
            setMessages((prev) =>
              prev.some((m) => m.id === reply.id)
                ? prev.map((m) => (m.id === reply.id ? reply : m))
                : [...prev.filter((m) => m.id !== tempReplyId), reply],
            );
            setLevel(msg.level as CEFRLevel);
            break;
          }
          case "error":
            failure = msg.error;
            break;
        }
      });
    } catch {
      // Handled below, together with a stream that ended without `done`.
    } finally {
      if (!finished) {
        // A reply that was never saved would vanish on reload, so it goes now.
        // One that reached `reviewing` was saved, and stays: only its
        // correction and suggestions are missing.
        setMessages((prev) => prev.filter((m) => m.id !== tempReplyId));
        setError(
          replied
            ? "Could not check your sentence this time."
            : (failure ?? "Could not get a reply. Please try again."),
        );
      }
      setPhase("idle");
    }
  };

  // Spoken messages from earlier visits: the reply to each remembers it.
  const spoken = new Set(spokenIds);
  messages.forEach((m, i) => {
    if (m.role !== "teacher" || !m.payload?.learnerSpoke) return;
    const said = messages.slice(0, i).findLast((prev) => prev.role === "user");
    if (said) spoken.add(said.id);
  });

  // The person's name stays hidden until they say it themselves — unless the
  // scene already says it, which only a context's can: there, the learner may
  // already know them.
  const introduced =
    scene !== null &&
    (mentionsName(scene.text, scene.personaName) ||
      messages.some((m) => m.role === "teacher" && mentionsName(m.content, scene.personaName)));
  const personaName = introduced && scene ? scene.personaName : null;
  const avatar = personaName ? personaName.charAt(0).toUpperCase() : "?";
  const latestReplyId = [...messages].reverse().find((m) => m.role === "teacher")?.id;
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="mx-auto flex h-[100dvh] max-w-3xl flex-col">
      {/* Header — above the chat, so the "+ Nova" menu opens over it. */}
      <header className="relative z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/70 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg text-white shadow-sm">
            {scene?.place.emoji ?? "🗣️"}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold leading-tight text-slate-800 dark:text-slate-100">
              {personaName ?? scene?.place.label ?? "English Tutor"}
            </h1>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {!scene
                ? "Conversas em inglês"
                : personaName
                  ? scene.place.label
                  : "Alguém novo · puxe conversa"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LevelBadge level={level} />

          <ThemeToggle initial={user.theme} />

          <Link
            href="/settings"
            title="Configurações"
            aria-label="Configurações"
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path
                fillRule="evenodd"
                d="M8.34 1.804A1 1 0 019.32 1h1.36a1 1 0 01.98.804l.295 1.473c.497.144.97.34 1.409.582l1.25-.834a1 1 0 011.271.124l.962.962a1 1 0 01.124 1.272l-.834 1.25c.242.44.438.912.582 1.408l1.473.296a1 1 0 01.804.98v1.36a1 1 0 01-.804.98l-1.473.295a6.95 6.95 0 01-.582 1.409l.834 1.25a1 1 0 01-.124 1.271l-.962.962a1 1 0 01-1.272.124l-1.25-.834c-.44.242-.912.438-1.408.582l-.296 1.473a1 1 0 01-.98.804H9.32a1 1 0 01-.98-.804l-.295-1.473a6.957 6.957 0 01-1.409-.582l-1.25.834a1 1 0 01-1.271-.124l-.962-.962a1 1 0 01-.124-1.272l.834-1.25a6.957 6.957 0 01-.582-1.408l-1.473-.296A1 1 0 011 10.68V9.32a1 1 0 01.804-.98l1.473-.295c.144-.497.34-.97.582-1.409l-.834-1.25a1 1 0 01.124-1.271l.962-.962A1 1 0 015.383 3.03l1.25.834c.44-.242.912-.438 1.408-.582l.296-1.473zM10 13a3 3 0 100-6 3 3 0 000 6z"
                clipRule="evenodd"
              />
            </svg>
          </Link>

          {user.role === "admin" && (
            <Link
              href="/admin"
              title="Administração"
              aria-label="Administração"
              className="hidden h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 sm:grid dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path fillRule="evenodd" d="M10 1l7 3v5c0 4.25-2.9 8.06-7 9-4.1-.94-7-4.75-7-9V4l7-3zm0 5.5A2.25 2.25 0 107.75 8.75h4.5A2.25 2.25 0 0010 6.5z" clipRule="evenodd" />
              </svg>
            </Link>
          )}

          <NewConversationMenu
            contexts={contexts}
            disabled={sending || loading}
            onStart={handleNewConversation}
          />

          <div
            className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 sm:grid dark:bg-brand-900/50 dark:text-brand-200"
            title={`${user.name} · ${user.email}`}
          >
            {initial}
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              title="Sair"
              aria-label="Sair"
              className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path fillRule="evenodd" d="M3 4.75A2.75 2.75 0 015.75 2h4.5a.75.75 0 010 1.5h-4.5c-.69 0-1.25.56-1.25 1.25v10.5c0 .69.56 1.25 1.25 1.25h4.5a.75.75 0 010 1.5h-4.5A2.75 2.75 0 013 15.25V4.75z" clipRule="evenodd" />
                <path fillRule="evenodd" d="M13.03 6.22a.75.75 0 011.06 0l3.25 3.25a.75.75 0 010 1.06l-3.25 3.25a.75.75 0 11-1.06-1.06l1.97-1.97H8.75a.75.75 0 010-1.5h6.25l-1.97-1.97a.75.75 0 010-1.06z" clipRule="evenodd" />
              </svg>
            </button>
          </form>
        </div>
      </header>

      {/* Chat area */}
      <div className="scroll-slim flex-1 overflow-y-auto px-3 py-5 sm:px-5">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {loading ? (
            <div className="flex flex-col items-center gap-3 pt-16 text-center text-slate-400 dark:text-slate-500">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600 dark:border-brand-900 dark:border-t-brand-400" />
              <p className="text-sm">{creating ? "Setting the scene…" : "Loading…"}</p>
            </div>
          ) : (
            <>
              {scene && (
                <SceneCard
                  scene={scene}
                  nativeLanguage={user.nativeLanguage}
                  waitingForFirstMessage={messages.length === 0}
                />
              )}

              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  isLatestReply={m.id === latestReplyId}
                  avatar={avatar}
                  personaName={personaName}
                  nativeLanguage={user.nativeLanguage}
                  spoken={spoken.has(m.id)}
                />
              ))}

              {phase === "transcribing" && (
                <div className="animate-bubble-in flex justify-end" aria-live="polite" aria-label="Transcribing">
                  <div className="flex items-center gap-2 rounded-2xl rounded-tr-sm bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-3 text-white/90 shadow-sm">
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                      <path d="M10 2a2.5 2.5 0 00-2.5 2.5v5a2.5 2.5 0 005 0v-5A2.5 2.5 0 0010 2z" />
                      <path d="M5.5 9.5a.75.75 0 00-1.5 0 6 6 0 005.25 5.954V17H8a.75.75 0 000 1.5h4a.75.75 0 000-1.5h-1.25v-1.546A6 6 0 0016 9.5a.75.75 0 00-1.5 0 4.5 4.5 0 01-9 0z" />
                    </svg>
                    <span className="typing-dot h-2 w-2 rounded-full bg-white/80" />
                    <span className="typing-dot h-2 w-2 rounded-full bg-white/80" style={{ animationDelay: "0.15s" }} />
                    <span className="typing-dot h-2 w-2 rounded-full bg-white/80" style={{ animationDelay: "0.3s" }} />
                  </div>
                </div>
              )}

              {phase === "waiting" && <TypingIndicator avatar={avatar} />}

              {phase === "reviewing" && (
                <p className="ml-12 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500 dark:border-slate-700"
                  />
                  Checking your sentence…
                </p>
              )}
            </>
          )}

          {error && (
            <div className="mx-auto rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      {!loading && sessionId && (
        <ChatInput
          onSend={handleSend}
          onVoice={handleVoice}
          onTalkStart={handleTalkStart}
          disabled={sending}
        />
      )}
    </div>
  );
}
