"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signUpWithEmail } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        await signUpWithEmail(
          email.trim(),
          password,
          displayName.trim() || username.trim(),
          username.trim().toLowerCase()
        );
        router.replace("/chats");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Signup failed");
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="displayName">Имя</Label>
        <Input
          id="displayName"
          autoComplete="name"
          placeholder="Kussi"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="username">Ник</Label>
        <Input
          id="username"
          autoComplete="username"
          inputMode="text"
          pattern="[a-zA-Z0-9_]+"
          placeholder="kussi"
          value={username}
          onChange={(event) => setUsername(event.target.value.replace(/\s+/g, "").toLowerCase())}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Пароль</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="Минимум 6 символов"
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <p className="text-xs text-muted-foreground">
        Ник используется для поиска пользователей и создания direct chat.
      </p>
      <Button className="w-full" disabled={isPending} type="submit">
        {isPending ? "Создаем..." : "Создать аккаунт"}
      </Button>
    </form>
  );
}
