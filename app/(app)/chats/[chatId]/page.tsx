import { notFound } from "next/navigation";
import { ChatShell } from "@/components/chat-shell";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ChatListItem = Database["public"]["Functions"]["list_user_chats"]["Returns"][number];

export default async function ChatPage({
  params
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  const supabase = await createClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_path")
    .eq("id", user.id)
    .single();

  const rpcResult = await supabase.rpc("list_user_chats");
  const chats = (rpcResult.data ?? []) as ChatListItem[];
  const chat = chats.find((item) => item.chat_id === chatId);

  if (!profile || !chat) notFound();

  return (
    <ChatShell
      chat={{
        id: chat.chat_id,
        kind: chat.kind,
        title: chat.title,
        avatar_path: chat.avatar_path
      }}
      currentUser={profile}
    />
  );
}
