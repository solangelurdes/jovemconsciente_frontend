"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useSession } from "@/components_shell/session";
import { Confirm, Loading } from "@/components_ui/basics";
import UserForm from "@/components_ui/user-form";
import { apiSend, errorText } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { AdminUser } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const FILTERS = [
  { role: "", label: "Todos" },
  { role: "Pacient", label: "Pacientes" },
  { role: "Psy", label: "Profissionais" },
  { role: "Admin", label: "Administradores" },
];
const ROLE_LABEL = { Pacient: "Paciente", Psy: "Profissional", Admin: "Administrador" };

export default function UsersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Users />
    </Suspense>
  );
}

function Users() {
  const { user, notify } = useSession();
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const { data, error, reload } = useApi<AdminUser[]>("/admin/users");
  const [role, setRole] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDisable, setToDisable] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  if (!data) return <Loading error={error} onRetry={reload} />;
  const shown = data.filter(
    (u) => (!role || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())
  );

  async function setStatus(target: AdminUser, status: AdminUser["status"]) {
    setBusy(true);
    try {
      await apiSend("PATCH", `/admin/users/${target.id}/status`, { status });
      notify(status === "active" ? "Conta activada" : "Conta desactivada");
      setToDisable(null);
      reload();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Utilizadores</h1>
          <p>Gestão de contas e permissões</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setCreating(true)}>Criar utilizador</button>
      </div>

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            key={f.role}
            type="button"
            aria-pressed={role === f.role}
            className={`filter-chip${role === f.role ? " active" : ""}`}
            onClick={() => setRole(f.role)}
          >
            {f.label}
          </button>
        ))}
        {q && (
          <button type="button" className="filter-chip active" onClick={() => router.push("/admin/users")}>
            Pesquisa: {q} ✕
          </button>
        )}
      </div>

      <div className="table">
        <table>
          <thead>
            <tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Desde</th><th>Estado</th><th>Acções</th></tr>
          </thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={6} className="empty">Nenhum utilizador encontrado.</td></tr>}
            {shown.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong></td>
                <td>{u.email}</td>
                <td>{ROLE_LABEL[u.role]}</td>
                <td>{fmtDate(u.created_at)}</td>
                <td>
                  <span className={`status-pill ${u.status}`}>{u.status === "active" ? "Ativo" : "Inativo"}</span>
                </td>
                <td>
                  {u.id === user.id ? (
                    <span className="muted">A sua conta</span>
                  ) : u.status === "active" ? (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setToDisable(u)}>Desactivar</button>
                  ) : (
                    <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => setStatus(u, "active")}>
                      Activar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {creating && <UserForm onClose={() => setCreating(false)} />}
      {toDisable && (
        <Confirm
          title="Desactivar conta"
          text={`${toDisable.name} deixa de poder entrar na plataforma. Os dados são mantidos e pode reactivar a conta quando quiser. As consultas já marcadas não são canceladas.`}
          action="Desactivar"
          busy={busy}
          onConfirm={() => setStatus(toDisable, "inactive")}
          onClose={() => setToDisable(null)}
        />
      )}
    </>
  );
}
