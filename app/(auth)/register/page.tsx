import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <AuthCard
      title="Регистрация"
      description="Email verification отключен: аккаунт создается и активируется сразу."
      footer={
        <p className="text-sm text-muted-foreground">
          Уже есть аккаунт?{" "}
          <Link className="text-primary hover:underline" href="/login">
            Войти
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
