import { createClient } from "@/lib/supabase/browser";
import type { Database } from "@/types/database";
import { uploadChatAttachment, type UploadedAttachment } from "@/lib/media";

type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
type MessageInsert = Database["public"]["Tables"]["messages"]["Insert"];

export type ChatMessage = MessageRow & {
  optimistic?: boolean;
  sender?: {
    id: string;
    display_name: string;
    avatar_path: string | null;
  } | null;
};

const PAGE_SIZE = 30;

export async function fetchMessages(chatId: string, before?: string) {
  const supabase = createClient();

  let query = supabase
    .from("messages")
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey (
        id,
        display_name,
        avatar_path
      )
    `)
    .eq("chat_id", chatId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  if (before) {
    query = query.lt("created_at", before);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).reverse() as ChatMessage[];
}

export async function sendMessage(params: {
  chatId: string;
  body?: string;
  files?: File[];
  senderId: string;
  clientNonce?: string;
  messageId?: string;
}) {
  const supabase = createClient();
  const messageId = params.messageId ?? crypto.randomUUID();
  const clientNonce = params.clientNonce ?? crypto.randomUUID();

  let attachments: UploadedAttachment[] = [];
  if (params.files?.length) {
    attachments = await Promise.all(
      params.files.map((file) => uploadChatAttachment(params.chatId, messageId, file))
    );
  }

  const payload: MessageInsert = {
    id: messageId,
    chat_id: params.chatId,
    sender_id: params.senderId,
    body: params.body?.trim() || null,
    client_nonce: clientNonce,
    attachments,
    message_type: attachments.length ? "image" : "text"
  };

  const { data, error } = await supabase
    .from("messages")
    .insert(payload as never)
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey (
        id,
        display_name,
        avatar_path
      )
    `)
    .single();

  if (error) throw error;
  return data as ChatMessage;
}

export function subscribeToMessages(
  chatId: string,
  onInsert: (message: ChatMessage) => void,
  onUpdate?: (message: Partial<ChatMessage>) => void,
  onDelete?: (messageId: string) => void
) {
  const supabase = createClient();

  const channel = supabase
    .channel(`messages:${chatId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `chat_id=eq.${chatId}`
      },
      async (payload) => {
        const row = payload.new as MessageRow;
        const { data } = await supabase
          .from("messages")
          .select(`
            *,
            sender:profiles!messages_sender_id_fkey (
              id,
              display_name,
              avatar_path
            )
          `)
          .eq("id", row.id)
          .single();

        if (data) onInsert(data as ChatMessage);
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "messages",
        filter: `chat_id=eq.${chatId}`
      },
      (payload) => onUpdate?.(payload.new as ChatMessage)
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "messages",
        filter: `chat_id=eq.${chatId}`
      },
      (payload) => onDelete?.((payload.old as MessageRow).id)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
