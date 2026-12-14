"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Loading, StatusPill } from "@/components_ui/basics";
import ConsultActions from "@/components_ui/consult-actions";
import ConsultForm, { toOptions } from "@/components_ui/consult-form";
import { fmtDate, fmtTime, modalityLabel } from "@/lib/format";
import type { AdminUser, Consult } from "@/lib/types";
import { refreshAll, useApi } from "@/lib/use-api";

const FILTERS: { label: string; test: (c: Consult) => boolean }[] = [
  { label: "Todas", test: () => true },
  { label: "Marcadas", test: (c) => c.status === "Pendente" && !!c.psy },
  { label: "Por atribuir", test: (c) => c.status === "Pendente" && !c.psy },
  { label: "Realizadas", test: (c) => c.status === "Atendido" },
  { label: "Canceladas", test: (c) => c.status === "Cancelado" },
];

export default function AdminConsults() {
  const consults = useApi<Consult[]>("/consult/list_consults");
  const users = useApi<AdminUser[]>("/admin/users");
  const [filter, setFilter] = useState(FILTERS[0]);
  const [booking, setBooking] = useState(false);

  if (!consults.data || !users.data) return <Loading error={consults.error || users.error} onRetry={refreshAll} />;
  const shown = consults.data.filter(filter.test);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Consultas</h1>
          <p>Todas as consultas da plataforma</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setBooking(true)}><Plus /> Nova consulta</button>
      </div>

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={f === filter}
            className={`filter-chip${f === filter ? " active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="table">
        <table>
          <thead>
            <tr><th>Data</th><th>Paciente</th><th>Psicólogo</th><th>Motivo</th><th>Modalidade</th><th>Estado</th><th>Acções</th></tr>
          </thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={7} className="empty">Nenhuma consulta encontrada.</td></tr>}
            {shown.map((c) => (
              <tr key={c.id}>
                <td>{fmtDate(c.dateTime)} {fmtTime(c.dateTime)}</td>
                <td><strong>{c.pacient.name}</strong></td>
                <td>{c.psy?.name ?? "—"}</td>
                <td>{c.reason}</td>
                <td>{modalityLabel(c)}{c.type === "Anonimato" && " · Anónima"}</td>
                <td><StatusPill consult={c} /></td>
                <td><ConsultActions consult={c} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {booking && (
        <ConsultForm
          pacients={toOptions(users.data, "Pacient")}
          psys={toOptions(users.data, "Psy")}
          onClose={() => setBooking(false)}
        />
      )}
    </>
  );
}
