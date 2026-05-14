"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Search, UserPlus } from "lucide-react";
import {
  createOrGetDirectChat,
  listUserChats,
  searchProfiles,
  type ChatListItem,
  type DirectoryProfile
} from "@/lib/chat-directory";
import { signOutLocal } from "@/lib/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatsHubProps = {
  currentUser: {
    id: string;
    username: string;
    display_name: string;
    avatar_path: string | null;
  };
  initialChats: ChatListItem[];
};

export function ChatsHub({ currentUser, initialChats }: ChatsHubProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<DirectoryProfile[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [chats, setChats] = useState(initialChats);
  const [creatingFor, setCreatingFor] = useState<string | null>(null);
  const [isRefreshing, startRefreshTransition] = useTransition();
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    const normalized = deferredQuery.trim();

    if (normalized.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    let active = true;

    searchProfiles(normalized)
      .then((data) => {
        if (!active) return;
        setResults(data);
        setSearchError(null);
      })
      .catch((error) => {
        if (!active) return;
        setSearchError(error instanceof Error ? error.message : "Search failed");
      });

    return () => {
      active = false;
    };
  }, [deferredQuery]);

  function refreshChats() {
    startRefreshTransition(async () => {
      const fresh = await listUserChats();
      setChats(fresh);
    });
  }

  async function handleCreateChat(profile: DirectoryProfile) {
    setCreatingFor(profile.id);
    try {
      const chatId = await createOrGetDirectChat(profile.id);
      refreshChats();
      router.push(`/chats/${chatId}`);
    } finally {
      setCreatingFor(null);
    }
  }

  async function handleLogout() {
    await signOutLocal();
    window.location.href = "/login";
  }

  return (
    <div className="app-shell flex flex-col bg-background">
      <header className="safe-top shrink-0 border-b border-white/10 bg-slate-950/70 px-4 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold">SMI Messenger</p>
            <p className="text-xs text-muted-foreground">
              @{currentUser.username} · {currentUser.display_name}
            </p>
          </div>
          <Button onClick={handleLogout} size="icon" variant="ghost">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">
        <div className="mx-auto grid h-full max-w-6xl gap-6 px-4 py-4 md:grid-cols-[380px_minmax(0,1fr)]">
          <section className="glass flex min-h-0 flex-col rounded-3xl p-4">
            <div className="mb-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-10"
                  placeholder="Поиск по нику"
                  value={query}
                  onChange={(event) => setQuery(event.target.value.toLowerCase())}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Введи минимум 2 символа ника, чтобы найти пользователя и открыть direct chat.
              </p>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              <div className="chat-scroll h-full space-y-3 pr-1">
                {deferredQuery.trim().length >= 2 ? (
                  results.length ? (
                    results.map((profile) => (
                      <div
                        key={profile.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{profile.display_name}</p>
                          <p className="truncate text-xs text-muted-foreground">@{profile.username}</p>
                        </div>
                        <Button
                          disabled={creatingFor === profile.id}
                          onClick={() => void handleCreateChat(profile)}
                          size="sm"
                        >
                          {creatingFor === profile.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserPlus className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-muted-foreground">
                      {searchError || "Ничего не найдено."}
                    </div>
                  )
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-muted-foreground">
                    Найди пользователя по @username.
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="glass min-h-0 rounded-3xl p-4">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Мои чаты</h2>
                <p className="text-xs text-muted-foreground">
                  {isRefreshing ? "Обновляем..." : `${chats.length} active chats`}
                </p>
              </div>
              <Button onClick={refreshChats} size="sm" variant="secondary">
                Обновить
              </Button>
            </div>

            <div className="chat-scroll h-[calc(100%-4rem)] space-y-3 pr-1">
              {chats.length ? (
                chats.map((chat) => (
                  <Link
                    key={chat.chat_id}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 transition-colors hover:bg-white/10"
                    href={`/chats/${chat.chat_id}`}
                  >
                    <Avatar className="h-11 w-11 border border-white/10 bg-white/10">
                      <AvatarFallback>{(chat.title || "D").slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{chat.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {chat.peer_username ? `@${chat.peer_username}` : chat.kind}
                      </p>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-muted-foreground">
                  Чатов пока нет. Найди пользователя слева и создай direct chat.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
