"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthHero from "@/components_ui/auth-hero";
import { Field, FormError } from "@/components_ui/basics";
import ProfileFields from "@/components_ui/profile-fields";
import { apiFetch, apiSend, errorText } from "@/lib/api";
import { closeSocket } from "@/lib/socket";
import type { Settings } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function Register() {
  const router = useRouter();
  const { data: settings } = useApi<Settings>("/settings");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("password") !== form.get("confirm")) return setError("As palavras-passe não coincidem");
    if (!(form.get("file") as File)?.size) form.delete("file");

    setBusy(true);
    setError("");
    try {
      await apiFetch("/auth/register", { method: "POST", body: form });
      await apiSend("POST", "/auth/login", { email: form.get("email"), password: form.get("password") });
      closeSocket();
      router.push("/pacients/home");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <AuthHero name={settings?.platform_name ?? "Jovem Consciente"} sticky />
      <div className="login-form-wrap">
        <div className="login-card wide">
          <h2>Criar conta</h2>
          <p className="subtitle">Comece o seu acompanhamento</p>
          {settings?.allow_registration === false ? (
            <p>O registo de novas contas está fechado de momento.</p>
          ) : (
            <form onSubmit={submit}>
              <ProfileFields role="Pacient" />
              <div className="form-row">
                <Field label="Confirmar palavra-passe">
                  {(id) => <input id={id} name="confirm" type="password" autoComplete="new-password" required />}
                </Field>
                <Field label="Fotografia (opcional)">
                  {(id) => <input id={id} name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.avif" />}
                </Field>
              </div>
              <FormError message={error} />
              <button className="btn-primary" disabled={busy}>{busy ? "A criar…" : "Criar conta"}</button>
            </form>
          )}
          <div className="login-footer">
            Já tem conta? <Link href="/login">Iniciar sessão</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
