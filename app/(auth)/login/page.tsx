"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthHero from "@/components_ui/auth-hero";
import { Field, FormError } from "@/components_ui/basics";
import { apiSend, errorText } from "@/lib/api";
import { closeSocket } from "@/lib/socket";
import type { Role, Settings, User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

// Página inicial de cada perfil: quem decide é a conta, não o utilizador
const HOME: Record<Role, string> = {
  Pacient: "/pacients/home",
  Psy: "/psy/home",
  Admin: "/admin/home",
};

export default function Login() {
  const router = useRouter();
  const { data: settings } = useApi<Settings>("/settings");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { user } = await apiSend<{ user: User }>(
        "POST",
        "/auth/login",
        Object.fromEntries(new FormData(e.currentTarget))
      );
      closeSocket(); // uma ligação antiga pertenceria ao utilizador anterior
      router.push(HOME[user.role]);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <AuthHero name={settings?.platform_name ?? "Jovem Consciente"} />
      <div className="login-form-wrap">
        <div className="login-card">
          <h2>Bem-vindo de volta</h2>
          <p className="subtitle">Inicie sessão para continuar</p>
          <form onSubmit={submit}>
            <Field label="Email">
              {(id) => <input id={id} name="email" type="email" autoComplete="email" placeholder="nome@exemplo.com" required />}
            </Field>
            <Field label="Palavra-passe">
              {(id) => <input id={id} name="password" type="password" autoComplete="current-password" placeholder="••••••••" required />}
            </Field>
            <FormError message={error} />
            <button className="btn-primary" disabled={busy}>{busy ? "A entrar…" : "Entrar na plataforma"}</button>
          </form>
          {settings?.allow_registration !== false && (
            <div className="login-footer">
              Ainda não tem conta? <Link href="/register">Criar conta</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
