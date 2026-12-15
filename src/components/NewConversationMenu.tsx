"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { ContextOption } from "@/lib/contexts";
import { LinkPending } from "./LinkPending";

/**
 * "+ Nova": Random — a person and a place rolled at random — or one of the
 * conversations the learner set up in settings (lib/contexts.ts).
 *
 * A disclosure, not an ARIA menu: Tab moves through the options, Esc or a click
 * outside closes it. On a phone it spans the header (the nearest positioned
 * ancestor); from `sm` up it hangs under the button.
 */
export function NewConversationMenu({
  contexts,
  disabled,
  onStart,
}: {
  contexts: ContextOption[];
  disabled: boolean;
  /** Null for Random. */
  onStart: (contextId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // Nothing to pick while a turn or another conversation is on its way.
  const shown = open && !disabled;

  useEffect(() => {
    if (!shown) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [shown]);

  const start = (contextId: string | null) => {
    setOpen(false);
    onStart(contextId);
  };

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        disabled={disabled}
        aria-expanded={shown}
        aria-controls={panelId}
        title="Nova conversa"
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        + Nova
      </button>

      {shown && (
        <div
          id={panelId}
          className="animate-bubble-in absolute inset-x-3 top-full z-30 mt-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg sm:inset-x-auto sm:right-0 sm:w-80 dark:border-slate-700 dark:bg-slate-900"
        >
          <MenuOption
            icon="🎲"
            title="Random"
            detail="Uma pessoa e um lugar sorteados"
            onClick={() => start(null)}
          />

          <p className="mt-1.5 border-t border-slate-100 px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
            Seus contextos
          </p>
          {contexts.length === 0 ? (
            <p className="px-3 pb-2 text-sm text-slate-500 dark:text-slate-400">
              Descreva uma conversa do seu jeito — quem é a pessoa, onde vocês
              estão — e ela aparece aqui.{" "}
              <Link
                href="/settings#contextos"
                className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                <LinkPending>Criar um contexto</LinkPending>
              </Link>
            </p>
          ) : (
            <>
              {contexts.map((context) => (
                <MenuOption
                  key={context.id}
                  icon="💬"
                  title={context.name}
                  detail={context.preview}
                  onClick={() => start(context.id)}
                />
              ))}
              <Link
                href="/settings#contextos"
                className="mt-1 block rounded-xl px-3 py-2 text-xs font-semibold text-brand-600 transition hover:bg-slate-50 dark:text-brand-400 dark:hover:bg-slate-800"
              >
                <LinkPending>Gerenciar contextos</LinkPending>
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MenuOption({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: string;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 dark:hover:bg-slate-800 dark:focus-visible:ring-brand-700"
    >
      <span aria-hidden className="mt-0.5 text-base">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
          {title}
        </span>
        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>
      </span>
    </button>
  );
}
