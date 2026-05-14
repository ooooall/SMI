"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, LogOut } from "lucide-react";
import { signOutLocal } from "@/lib/auth";
import { useChatMessages } from "@/hooks/use-chat-messages";
import { Button } from "@/components/ui/button";
import { MessageComposer } from "@/components/message-composer";
import { MessageList } from "@/components/message-list";

type ChatShellProps = {
  chat: {
    id: string;
    kind: string;
    title: string | null;
    avatar_path: string | null;
  };
  currentUser: {
    id: string;
    username: string;
    display_name: string;
    avatar_path: string | null;
  };
};

export function ChatShell({ chat, currentUser }: ChatShellProps) {
  const { messages, loadOlder, loadingInitial, loadingMore, hasMore, send } = useChatMessages(
    chat.id,
    currentUser
  );
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const topSentinelRef = useRef<HTMLDivElement | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);

  useEffect(() => {
    const root = scrollerRef.current;
    const target = topSentinelRef.current;
    if (!root || !target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loadingMore) {
          loadOlder();
        }
      },
      {
        root,
        threshold: 0.1
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadOlder, loadingMore]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const nearBottom = root.scrollHeight - root.scrollTop - root.clientHeight < 160;
    if (nearBottom) {
      requestAnimationFrame(() => {
        root.scrollTop = root.scrollHeight;
      });
    }
  }, [messages]);

  async function handleSend(text: string, files: File[]) {
    setComposerError(null);
    try {
      await send(text, files);
    } catch (error) {
      setComposerError(error instanceof Error ? error.message : "Не удалось отправить сообщение");
    }
  }

  async function handleLogout() {
    await signOutLocal();
    window.location.href = "/login";
  }

  return (
    <div className="app-shell flex flex-col bg-background">
      <header className="safe-top shrink-0 border-b border-white/10 bg-slate-950/70 px-4 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold">{chat.title || "Direct chat"}</p>
            <p className="text-xs text-muted-foreground">
              {loadingInitial ? "Подключение..." : "Realtime active"}
            </p>
          </div>
          <Button onClick={handleLogout} size="icon" variant="ghost">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">
        <div ref={scrollerRef} className="chat-scroll mx-auto flex h-full max-w-4xl flex-col px-4 pb-4 pt-4">
          <div ref={topSentinelRef} className="flex h-12 items-center justify-center">
            {loadingMore ? (
              <span className="text-xs text-muted-foreground">Загружаем старые сообщения...</span>
            ) : hasMore ? (
              <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <ArrowDown className="h-3.5 w-3.5 rotate-180" />
                Потяни выше для истории
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">Начало истории</span>
            )}
          </div>

          <MessageList currentUserId={currentUser.id} messages={messages} />
        </div>
      </main>

      <footer className="input-safe shrink-0 border-t border-white/10 bg-slate-950/85 px-4 pt-3 backdrop-blur-xl">
        <div className="mx-auto max-w-4xl">
          <MessageComposer onSend={handleSend} />
          {composerError ? <p className="mt-2 text-sm text-red-400">{composerError}</p> : null}
        </div>
      </footer>
    </div>
  );
}
