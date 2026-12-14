"use client";

import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { Field, FormError, Loading, Toggle } from "@/components_ui/basics";
import { apiSend, errorText } from "@/lib/api";
import type { Settings } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SettingsPage() {
  const { data, error, reload } = useApi<Settings>("/settings");
  if (!data) return <Loading error={error} onRetry={reload} />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { notify } = useSession();
  const [registration, setRegistration] = useState(initial.allow_registration);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiSend("PUT", "/settings", {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        allow_registration: registration,
      });
      notify("Configurações guardadas. O nome actualiza ao recarregar a página");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="page-header">
        <div>
          <h1>Configurações</h1>
          <p>Parâmetros gerais da plataforma</p>
        </div>
        <button className="btn btn-gold" disabled={busy}>Guardar alterações</button>
      </div>
      <FormError message={error} />
      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Geral</h3>
          <Field label="Nome da plataforma">
            {(id) => <input id={id} name="platform_name" defaultValue={initial.platform_name} maxLength={60} required />}
          </Field>
          <Field label="Duração habitual das consultas">
            {(id) => (
              <select id={id} name="default_duration" defaultValue={initial.default_duration}>
                {[30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>{m} minutos</option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <div className="card">
          <h3>Acesso & Privacidade</h3>
          <div className="share-toggle">
            <div className="label">
              Registo aberto
              <div className="muted">Qualquer pessoa pode criar uma conta de paciente</div>
            </div>
            <Toggle on={registration} onChange={setRegistration} label="Registo aberto" />
          </div>
          <div className="share-toggle">
            <div className="label">
              Conteúdo clínico reservado
              <div className="muted">Diários, conversas e fichas não são visíveis para administradores</div>
            </div>
            <span style={{ color: "var(--success)", fontWeight: 600, whiteSpace: "nowrap" }}>● Ativo</span>
          </div>
        </div>
      </div>
    </form>
  );
}
