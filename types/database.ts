export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name: string;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      chats: {
        Row: {
          id: string;
          kind: "direct" | "group";
          title: string | null;
          avatar_path: string | null;
          created_by: string;
          last_message_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          kind: "direct" | "group";
          title?: string | null;
          avatar_path?: string | null;
          created_by: string;
          last_message_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          kind?: "direct" | "group";
          title?: string | null;
          avatar_path?: string | null;
          created_by?: string;
          last_message_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      chat_members: {
        Row: {
          chat_id: string;
          user_id: string;
          role: "owner" | "admin" | "member";
          last_read_message_id: string | null;
          last_read_at: string | null;
          created_at: string;
        };
        Insert: {
          chat_id: string;
          user_id: string;
          role?: "owner" | "admin" | "member";
          last_read_message_id?: string | null;
          last_read_at?: string | null;
          created_at?: string;
        };
        Update: {
          chat_id?: string;
          user_id?: string;
          role?: "owner" | "admin" | "member";
          last_read_message_id?: string | null;
          last_read_at?: string | null;
          created_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          chat_id: string;
          sender_id: string;
          client_nonce: string;
          body: string | null;
          message_type: "text" | "image" | "file" | "system";
          attachments: Json;
          reply_to_id: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          chat_id: string;
          sender_id: string;
          client_nonce?: string;
          body?: string | null;
          message_type?: "text" | "image" | "file" | "system";
          attachments?: Json;
          reply_to_id?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          chat_id?: string;
          sender_id?: string;
          client_nonce?: string;
          body?: string | null;
          message_type?: "text" | "image" | "file" | "system";
          attachments?: Json;
          reply_to_id?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_direct_chat: {
        Args: { peer_id: string };
        Returns: string;
      };
      search_profiles: {
        Args: { q: string; lim?: number };
        Returns: {
          id: string;
          username: string;
          display_name: string;
          avatar_path: string | null;
        }[];
      };
      list_user_chats: {
        Args: Record<string, never>;
        Returns: {
          chat_id: string;
          kind: string;
          title: string;
          avatar_path: string | null;
          peer_id: string | null;
          peer_username: string | null;
          peer_display_name: string | null;
          last_message_at: string | null;
          updated_at: string;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
