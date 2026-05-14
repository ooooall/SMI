import { createClient } from "@/lib/supabase/browser";
import type { Database } from "@/types/database";

export type DirectoryProfile = Database["public"]["Functions"]["search_profiles"]["Returns"][number];
export type ChatListItem = Database["public"]["Functions"]["list_user_chats"]["Returns"][number];

export async function listUserChats() {
  const supabase = createClient();
  const { data, error } = await (supabase as any).rpc("list_user_chats");
  if (error) throw error;
  return (data ?? []) as ChatListItem[];
}

export async function searchProfiles(query: string) {
  const supabase = createClient();
  const { data, error } = await (supabase as any).rpc("search_profiles", {
    q: query,
    lim: 12
  });

  if (error) throw error;
  return (data ?? []) as DirectoryProfile[];
}

export async function createOrGetDirectChat(peerId: string) {
  const supabase = createClient();
  const { data, error } = await (supabase as any).rpc("create_direct_chat", {
    peer_id: peerId
  });

  if (error) throw error;
  return data;
}
