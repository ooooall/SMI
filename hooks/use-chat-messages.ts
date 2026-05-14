"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { fetchMessages, sendMessage, subscribeToMessages, type ChatMessage } from "@/lib/chat";

const PAGE_SIZE = 30;

export function useChatMessages(
  chatId: string,
  sender: { id: string; display_name: string; avatar_path: string | null }
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingInitial, startInitialTransition] = useTransition();
  const [loadingMore, startMoreTransition] = useTransition();
  const oldestCursorRef = useRef<string | null>(null);

  useEffect(() => {
    startInitialTransition(async () => {
      const initial = await fetchMessages(chatId);
      setMessages(initial);
      oldestCursorRef.current = initial[0]?.created_at ?? null;
      setHasMore(initial.length >= PAGE_SIZE);
    });

    const unsubscribe = subscribeToMessages(
      chatId,
      (incoming) => {
        setMessages((prev) => {
          const byId = prev.some((message) => message.id === incoming.id);
          const optimisticIndex = prev.findIndex(
            (message) => message.optimistic && message.client_nonce === incoming.client_nonce
          );

          if (byId) return prev;

          if (optimisticIndex !== -1) {
            const copy = [...prev];
            copy[optimisticIndex] = { ...incoming, optimistic: false };
            return copy;
          }

          return [...prev, incoming];
        });
      },
      (updated) => {
        setMessages((prev) => prev.map((message) => (
          message.id === updated.id ? { ...message, ...updated } : message
        )));
      },
      (messageId) => {
        setMessages((prev) => prev.filter((message) => message.id !== messageId));
      }
    );

    return unsubscribe;
  }, [chatId]);

  async function loadOlder() {
    if (!hasMore || !oldestCursorRef.current) return;

    startMoreTransition(async () => {
      const older = await fetchMessages(chatId, oldestCursorRef.current ?? undefined);
      if (!older.length) {
        setHasMore(false);
        return;
      }

      oldestCursorRef.current = older[0]?.created_at ?? oldestCursorRef.current;
      setMessages((prev) => [...older, ...prev]);
      setHasMore(older.length >= PAGE_SIZE);
    });
  }

  async function send(body: string, files: File[] = []) {
    const trimmed = body.trim();
    if (!trimmed && files.length === 0) return;

    const tempId = crypto.randomUUID();
    const clientNonce = crypto.randomUUID();

    const optimistic: ChatMessage = {
      id: tempId,
      chat_id: chatId,
      sender_id: sender.id,
      body: trimmed || null,
      client_nonce: clientNonce,
      attachments: [],
      message_type: files.length ? "image" : "text",
      reply_to_id: null,
      deleted_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      optimistic: true,
      sender
    };

    setMessages((prev) => [...prev, optimistic]);

    try {
      const real = await sendMessage({
        chatId,
        body: trimmed,
        files,
        senderId: sender.id,
        clientNonce,
        messageId: tempId
      });

      setMessages((prev) => prev.map((message) => (
        message.id === tempId ? { ...real, optimistic: false } : message
      )));
    } catch (error) {
      setMessages((prev) => prev.filter((message) => message.id !== tempId));
      throw error;
    }
  }

  return {
    messages,
    hasMore,
    loadingInitial,
    loadingMore,
    loadOlder,
    send
  };
}
