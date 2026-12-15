import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { conversationContexts, userMemories } from "@/lib/db/schema";
import type { MemoryCategory } from "@/lib/db/schema";
import {
  currentUserQuery,
  getSessionTokenHash,
  sessionUserId,
  userOrRedirect,
} from "@/lib/auth/session";
import {
  forgetMemoryAction,
  logoutAction,
  logoutAllOtherSessionsAction,
} from "@/lib/auth/actions";
import { LevelSettingsForm } from "@/components/LevelSettingsForm";
import { LanguageSettingsForm } from "@/components/LanguageSettingsForm";
import { ConversationContextsSettings } from "@/components/ConversationContextsSettings";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { LinkPending } from "@/components/LinkPending";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL: Record<MemoryCategory, string> = {
  personal: "Pessoal",
  family: "Família",
  work: "Trabalho",
  education: "Educação",
  preferences: "Preferências",
  goals: "Objetivos",
  health: "Saúde",
  other: "Outros",
};

export default async function SettingsPage() {
  const tokenHash = await getSessionTokenHash();
  if (!tokenHash) redirect("/login");
  const userId = sessionUserId(tokenHash);
  // Who is asking and everything on the page, in one round-trip.
  const [userRows, memories, contexts] = await db.batch([
    currentUserQuery(tokenHash),
    db
      .select()
      .from(userMemories)
      .where(eq(userMemories.userId, userId))
      .orderBy(desc(userMemories.updatedAt)),
    db
      .select({
        id: conversationContexts.id,
        name: conversationContexts.name,
        prompt: conversationContexts.prompt,
      })
      .from(conversationContexts)
      .where(eq(conversationContexts.userId, userId))
      .orderBy(asc(conversationContexts.createdAt)),
  ]);
  const user = userOrRedirect(userRows[0]?.user);

  return (
    <main className="mx-auto min-h-[100dvh] max-w-2xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Configurações
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user.name} · {user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/app"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <LinkPending>← Voltar às conversas</LinkPending>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Sair
            </button>
          </form>
        </div>
      </header>

      {/* English level */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Nível de inglês
        </h2>
        <LevelSettingsForm initialLevel={user.englishLevel} />
      </section>

      {/* Native language (drives the in-app translator) */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Língua nativa
        </h2>
        <LanguageSettingsForm initialLanguage={user.nativeLanguage} />
      </section>

      {/* Conversations the learner sets up themselves ("+ Nova" links here) */}
      <section
        id="contextos"
        className="mb-8 scroll-mt-6 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
      >
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Contextos de conversa
        </h2>
        <ConversationContextsSettings initialContexts={contexts} />
      </section>

      {/* Security */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Senha
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Trocar sua senha desconecta automaticamente as outras sessões que
          estiverem abertas.
        </p>
        <ChangePasswordForm />
        <form action={logoutAllOtherSessionsAction} className="mt-4">
          <button
            type="submit"
            className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Sair de todos os outros dispositivos
          </button>
        </form>
      </section>

      {/* Memory */}
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          O que o app sabe sobre você
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Fatos que você contou nas conversas (família, trabalho, objetivos…).
          As pessoas com quem você conversa não sabem nada disso — cada uma
          acabou de te conhecer. O app usa só para que as sugestões de resposta
          falem da sua vida de verdade. Você pode apagar qualquer um.
        </p>

        {memories.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/50 px-4 py-6 text-center text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-500">
            Nada guardado ainda. Conforme você conversa, o app vai te conhecendo.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {memories.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {m.fact}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {CATEGORY_LABEL[m.category]}
                  </p>
                </div>
                <form action={forgetMemoryAction} className="shrink-0">
                  <input type="hidden" name="memoryId" value={m.id} />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    Esquecer
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">
        English Conversation Tutor
      </p>
    </main>
  );
}
