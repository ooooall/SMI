import { redirect } from "next/navigation";
import { ChatsHub } from "@/components/chats-hub";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ChatListItem = Database["public"]["Functions"]["list_user_chats"]["Returns"][number];

export default async function ChatsPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_path")
    .eq("id", user.id)
    .single();

  const rpcResult = await supabase.rpc("list_user_chats");
  const chats = (rpcResult.data ?? []) as ChatListItem[];

  if (!profile) redirect("/login");

  return <ChatsHub currentUser={profile} initialChats={chats} />;
}
