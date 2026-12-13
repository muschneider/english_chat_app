import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { conversationContexts } from "@/lib/db/schema";
import { requireApprovedUser } from "@/lib/auth/session";
import { toContextOption } from "@/lib/contexts";
import { ChatApp } from "@/components/ChatApp";

export const dynamic = "force-dynamic";

export default async function AppPage() {
  const user = await requireApprovedUser();
  const contexts = await db
    .select({
      id: conversationContexts.id,
      name: conversationContexts.name,
      prompt: conversationContexts.prompt,
    })
    .from(conversationContexts)
    .where(eq(conversationContexts.userId, user.id))
    .orderBy(asc(conversationContexts.createdAt));

  return (
    <ChatApp
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        theme: user.theme,
        englishLevel: user.englishLevel,
        nativeLanguage: user.nativeLanguage,
      }}
      contexts={contexts.map(toContextOption)}
    />
  );
}
