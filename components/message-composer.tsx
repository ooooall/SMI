"use client";

import { useRef, useState } from "react";
import { ImagePlus, SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function MessageComposer({
  onSend
}: {
  onSend: (text: string, files: File[]) => Promise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  async function submit() {
    if (sending) return;
    if (!message.trim() && files.length === 0) return;

    setSending(true);
    try {
      await onSend(message, files);
      setMessage("");
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <div className="glass rounded-[28px] p-3">
      {files.length ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {files.map((file) => (
            <span
              key={`${file.name}-${file.size}`}
              className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-muted-foreground"
            >
              {file.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex items-end gap-3">
        <Button
          className="shrink-0"
          onClick={() => fileInputRef.current?.click()}
          size="icon"
          type="button"
          variant="secondary"
        >
          <ImagePlus className="h-4 w-4" />
        </Button>

        <input
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          multiple
          onChange={(event) => setFiles(Array.from(event.target.files || []))}
          type="file"
        />

        <Textarea
          className="min-h-[44px] max-h-40 flex-1 resize-none bg-transparent"
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Сообщение"
          rows={1}
          value={message}
        />

        <Button className="shrink-0" disabled={sending} onClick={() => void submit()} size="icon" type="button">
          <SendHorizonal className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
