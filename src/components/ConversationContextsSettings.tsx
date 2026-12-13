"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CONTEXT_LIMITS, type ConversationContextView } from "@/lib/contexts";
import {
  createConversationContextAction,
  deleteConversationContextAction,
  updateConversationContextAction,
} from "@/lib/auth/actions";
import { ErrorNote } from "./auth/AuthShell";

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-500 dark:focus:ring-brand-900/60";
const SMALL_BUTTON_CLASS =
  "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800";

/**
 * The learner's conversation contexts (lib/contexts.ts): the list, and one form
 * — to write a new context, or in place of the one being edited.
 *
 * The list lives in React state, like the level and language pickers keep
 * their value: it shows exactly what was saved, straight away.
 */
export function ConversationContextsSettings({
  initialContexts,
}: {
  initialContexts: ConversationContextView[];
}) {
  const [contexts, setContexts] = useState(initialContexts);
  /** Where the form is open: a context's id, "new", or null. */
  const [editing, setEditing] = useState<string | null>(null);
  /** The context whose "Apagar" is waiting for a confirmation. */
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [deletePending, startDelete] = useTransition();

  const full = contexts.length >= CONTEXT_LIMITS.perUser;

  const open = (target: string) => {
    setEditing(target);
    setConfirmingDelete(null);
  };

  const onSaved = (saved: ConversationContextView) => {
    setContexts((prev) =>
      prev.some((c) => c.id === saved.id)
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved],
    );
    setEditing(null);
  };

  const remove = (id: string) => {
    startDelete(async () => {
      const res = await deleteConversationContextAction(id);
      if (res.ok) setContexts((prev) => prev.filter((c) => c.id !== id));
      setConfirmingDelete(null);
    });
  };

  return (
    <div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Monte uma conversa do seu jeito. Escreva, como um prompt, quem é a
        pessoa, onde vocês estão e o que está acontecendo — em português ou em
        inglês. Seus contextos aparecem no “+ Nova”, ao lado do Random.
      </p>

      {contexts.length === 0 && editing !== "new" && (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/50 px-4 py-6 text-center text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-500">
          Nenhum contexto ainda.
        </p>
      )}

      {contexts.length > 0 && (
        <ul className="mt-4 space-y-2">
          {contexts.map((c) =>
            editing === c.id ? (
              <li key={c.id}>
                <ContextForm context={c} onSaved={onSaved} onCancel={() => setEditing(null)} />
              </li>
            ) : (
              <li
                key={c.id}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {c.name}
                </p>
                <p className="mt-0.5 line-clamp-3 whitespace-pre-line break-words text-sm text-slate-500 dark:text-slate-400">
                  {c.prompt}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                  {confirmingDelete === c.id ? (
                    <>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Apagar este contexto?
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(c.id)}
                        disabled={deletePending}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                      >
                        {deletePending ? "Apagando…" : "Apagar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(null)}
                        disabled={deletePending}
                        className={SMALL_BUTTON_CLASS}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => open(c.id)} className={SMALL_BUTTON_CLASS}>
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(c.id)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        Apagar
                      </button>
                    </>
                  )}
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <div className="mt-4">
        {editing === "new" ? (
          <ContextForm onSaved={onSaved} onCancel={() => setEditing(null)} />
        ) : full ? (
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Você chegou ao limite de {CONTEXT_LIMITS.perUser} contextos. Apague
            um para criar outro.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => open("new")}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            + Novo contexto
          </button>
        )}
      </div>
    </div>
  );
}

/** Writes a new context, or edits `context`. */
function ContextForm({
  context,
  onSaved,
  onCancel,
}: {
  context?: ConversationContextView;
  onSaved: (context: ConversationContextView) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(context?.name ?? "");
  const [prompt, setPrompt] = useState(context?.prompt ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const input = { name, prompt };
      const res = context
        ? await updateConversationContextAction(context.id, input)
        : await createConversationContextAction(input);
      if (res.ok) onSaved(res.context);
      else setError(res.error);
    });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800/60 dark:bg-slate-900/60"
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Nome
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={CONTEXT_LIMITS.name}
          placeholder="Ex.: Entrevista de emprego"
          required
          autoFocus
          className={INPUT_CLASS}
        />
        <span className="mt-1.5 block text-xs text-slate-400 dark:text-slate-500">
          É como ele aparece no “+ Nova”.
        </span>
      </label>

      <label className="block">
        <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          Prompt
          <span className="text-xs font-normal tabular-nums text-slate-400 dark:text-slate-500">
            {prompt.length}/{CONTEXT_LIMITS.promptMax}
          </span>
        </span>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={CONTEXT_LIMITS.promptMax}
          rows={7}
          required
          placeholder="Ex.: Você é recrutadora numa empresa de tecnologia em Austin e está me entrevistando por vídeo para uma vaga de desenvolvedor. Seja simpática, mas faça perguntas difíceis sobre a minha experiência."
          className={`${INPUT_CLASS} min-h-36 resize-y leading-relaxed`}
        />
      </label>

      <ul className="list-disc space-y-1 pl-5 text-xs text-slate-500 dark:text-slate-400">
        <li>
          O que você não disser — nome, idade, jeito de ser — é sorteado a cada
          conversa, então o mesmo contexto rende pessoas diferentes.
        </li>
        <li>Se a pessoa já te conhece, conte o que ela sabe de você (seu nome, por exemplo).</li>
        <li>
          Ela continua falando no seu nível, e a correção e as sugestões
          aparecem como sempre.
        </li>
      </ul>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Salvando…" : "Salvar contexto"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
