"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Avatar, Loading } from "@/components_ui/basics";
import UserForm from "@/components_ui/user-form";
import { age, fmtShort, plural } from "@/lib/format";
import type { PacientSummary } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function PacientsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Pacients />
    </Suspense>
  );
}

function Pacients() {
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const { data, error, reload } = useApi<PacientSummary[]>("/psy/pacients");
  const [creating, setCreating] = useState(false);

  if (!data) return <Loading error={error} onRetry={reload} />;
  const shown = data.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Os seus pacientes</h1>
          <p>{plural(data.length, "paciente", "pacientes")} em acompanhamento</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setCreating(true)}>
          <Plus /> Novo paciente
        </button>
      </div>

      {q && (
        <div className="filters">
          <button type="button" className="filter-chip active" onClick={() => router.push("/psy/pacients")}>
            Pesquisa: {q} ✕
          </button>
        </div>
      )}
      {shown.length === 0 && (
        <div className="card empty">
          {q ? "Nenhum paciente encontrado." : "Os pacientes aparecem aqui depois da primeira consulta consigo."}
        </div>
      )}

      <div className="grid grid-3">
        {shown.map((p) => {
          const years = age(p.birth_date);
          return (
            <Link className="card" key={p.id} href={`/psy/pacients/${p.id}`}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
                <Avatar name={p.name} photo={p.photo} size={44} />
                <div>
                  <h4>{p.name}</h4>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {years !== null && `${years} anos · `}{plural(p.sessions, "sessão", "sessões")}
                  </div>
                </div>
              </div>
              <p className="muted" style={{ marginBottom: 12 }}>{p.reason ?? "Motivo de consulta por preencher"}</p>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
                <span style={{ color: "var(--text-muted)" }}>
                  {p.next ? `Próxima: ${fmtShort(p.next)}` : "Sem consulta marcada"}
                </span>
                <span style={{ color: p.active ? "var(--success)" : "var(--text-muted)", fontWeight: 600 }}>
                  ● {p.active ? "Conta ativa" : "Conta inativa"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {creating && <UserForm onClose={() => setCreating(false)} />}
    </>
  );
}
