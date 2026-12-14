"use client";

import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { apiSend, errorText } from "@/lib/api";
import { refreshAll } from "@/lib/use-api";
import { FormError, Modal } from "./basics";
import ProfileFields from "./profile-fields";

// Criação de contas: o admin escolhe o perfil; o psicólogo só cria pacientes
export default function UserForm({ onClose }: { onClose: () => void }) {
  const { user, notify } = useSession();
  const isAdmin = user.role === "Admin";
  const [role, setRole] = useState("Pacient");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { message } = await apiSend("POST", isAdmin ? "/admin/users" : "/psy/pacients", {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        role,
      });
      notify(message);
      refreshAll();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={isAdmin ? "Novo utilizador" : "Novo paciente"} onClose={onClose}>
      <form onSubmit={submit}>
        <FormError message={error} />
        {isAdmin && (
          <div className="profile-toggle">
            {[["Pacient", "Paciente"], ["Psy", "Profissional"], ["Admin", "Administrador"]].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={role === value}
                className={role === value ? "active" : ""}
                onClick={() => setRole(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <ProfileFields role={role} passwordHint="Entregue-a à pessoa, que a pode alterar em “A minha conta”." />
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-gold" disabled={busy}>{busy ? "A criar…" : "Criar conta"}</button>
        </div>
      </form>
    </Modal>
  );
}
