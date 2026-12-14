"use client";

import { useState } from "react";
import { Field, FormError, Modal } from "@/components_ui/basics";
import { apiSend, errorText } from "@/lib/api";
import { dayKey, PROVINCES } from "@/lib/format";
import type { User } from "@/lib/types";
import { useSession } from "./session";

export default function AccountModal({ onClose, onSaved }: { onClose: () => void; onSaved: (user: User) => void }) {
  const { user, notify } = useSession();
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSaved(await apiSend<User>("PUT", "/auth/me", Object.fromEntries(new FormData(e.currentTarget))));
      notify("Dados actualizados");
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.password !== data.confirm) return setPasswordError("As palavras-passe não coincidem");
    setBusy(true);
    setPasswordError("");
    try {
      await apiSend("PUT", "/auth/password", data);
      notify("Palavra-passe alterada");
      onClose();
    } catch (err) {
      setPasswordError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="A minha conta" onClose={onClose}>
      <form onSubmit={saveProfile}>
        <FormError message={error} />
        <Field label="Nome">{(id) => <input id={id} name="name" defaultValue={user.name} required />}</Field>
        {user.role !== "Admin" && (
          <div className="form-row">
            <Field label="Contacto">
              {(id) => <input id={id} name="phone" type="tel" defaultValue={user.phone ?? ""} required />}
            </Field>
            <Field label="Morada">
              {(id) => (
                <select id={id} name="address" defaultValue={user.address ?? ""} required>
                  {[...new Set([user.address ?? "", ...PROVINCES])].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
            </Field>
            {user.role === "Pacient" && (
              <Field label="Data de nascimento">
                {(id) => (
                  <input id={id} name="birth_date" type="date" max={dayKey()} defaultValue={user.birth_date ?? ""} />
                )}
              </Field>
            )}
          </div>
        )}
        <div className="form-actions">
          <button className="btn btn-gold" disabled={busy}>Guardar dados</button>
        </div>
      </form>

      <h4 style={{ margin: "24px 0 16px" }}>Alterar palavra-passe</h4>
      <form onSubmit={savePassword}>
        <FormError message={passwordError} />
        <Field label="Palavra-passe actual">
          {(id) => <input id={id} name="current" type="password" autoComplete="current-password" required />}
        </Field>
        <div className="form-row">
          <Field label="Nova palavra-passe">
            {(id) => <input id={id} name="password" type="password" autoComplete="new-password" minLength={8} required />}
          </Field>
          <Field label="Confirmar">
            {(id) => <input id={id} name="confirm" type="password" autoComplete="new-password" minLength={8} required />}
          </Field>
        </div>
        <div className="form-actions">
          <button className="btn btn-outline" disabled={busy}>Alterar palavra-passe</button>
        </div>
      </form>
    </Modal>
  );
}
