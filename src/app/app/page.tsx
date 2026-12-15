import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { approvedUserOrRedirect, getSessionTokenHash } from "@/lib/auth/session";
import { loadChatScreen } from "@/lib/services/conversation";
import { CONVERSATION_COOKIE, parsePinnedConversation } from "@/lib/conversation-pin";
import { toContextOption } from "@/lib/contexts";
import { ChatApp } from "@/components/ChatApp";

export const dynamic = "force-dynamic";

export default async function AppPage() {
  const tokenHash = await getSessionTokenHash();
  if (!tokenHash) redirect("/login");
  const pinnedId = parsePinnedConversation((await cookies()).get(CONVERSATION_COOKIE)?.value);

  // The learner, their contexts and the conversation to open, in one
  // round-trip: the page arrives with the conversation already in it, instead
  // of the browser asking for it once the page has loaded.
  const screen = await loadChatScreen(tokenHash, pinnedId);
  const user = approvedUserOrRedirect(screen.user);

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
      contexts={screen.contexts.map(toContextOption)}
      initialConversation={screen.conversation}
      pinnedOnDevice={screen.pinned}
    />
  );
}
