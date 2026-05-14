import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <AuthCard
      title="Вход"
      description="Сессия сохраняется автоматически, повторный вход не нужен."
      footer={
        <p className="text-sm text-muted-foreground">
          Нет аккаунта?{" "}
          <Link className="text-primary hover:underline" href="/register">
            Создать
          </Link>
        </p>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
