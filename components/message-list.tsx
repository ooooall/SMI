"use client";

import { useEffect, useState } from "react";
import { createSignedMediaUrl } from "@/lib/media";
import type { ChatMessage } from "@/lib/chat";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function MediaAttachment({ path, name }: { path: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    createSignedMediaUrl(path)
      .then((signed) => {
        if (mounted) setUrl(signed);
      })
      .catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, [path]);

  if (!url) {
    return <div className="mt-2 h-48 w-48 animate-pulse rounded-2xl bg-white/10" />;
  }

  return (
    <img
      alt={name}
      className="mt-2 max-h-72 rounded-2xl border border-white/10 object-cover"
      loading="lazy"
      src={url}
    />
  );
}

export function MessageList({
  messages,
  currentUserId
}: {
  messages: ChatMessage[];
  currentUserId: string;
}) {
  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const mine = message.sender_id === currentUserId;
        const initials = message.sender?.display_name?.slice(0, 2).toUpperCase() || "U";

        return (
          <div
            key={message.id}
            className={cn("flex gap-3", mine ? "justify-end" : "justify-start")}
          >
            {!mine ? (
              <Avatar className="mt-1 h-9 w-9 border border-white/10 bg-white/10">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            ) : null}

            <div
              className={cn(
                "max-w-[82%] rounded-3xl px-4 py-3 shadow-soft",
                mine
                  ? "bg-primary text-primary-foreground"
                  : "border border-white/10 bg-white/5 text-foreground",
                message.optimistic && "opacity-70"
              )}
            >
              {!mine ? (
                <p className="mb-1 text-xs font-medium text-sky-300">
                  {message.sender?.display_name || "Unknown"}
                </p>
              ) : null}

              {message.body ? <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p> : null}

              {Array.isArray(message.attachments)
                ? message.attachments.map((attachment) => {
                    const item = attachment as { path?: string; name?: string };
                    if (!item.path) return null;
                    return (
                      <MediaAttachment
                        key={item.path}
                        name={item.name || "attachment"}
                        path={item.path}
                      />
                    );
                  })
                : null}

              <div className="mt-2 text-[11px] opacity-75">
                {new Date(message.created_at).toLocaleTimeString("ru-RU", {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
