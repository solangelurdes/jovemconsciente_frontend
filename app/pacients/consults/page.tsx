"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Loading, StatusPill } from "@/components_ui/basics";
import ConsultActions from "@/components_ui/consult-actions";
import ConsultForm from "@/components_ui/consult-form";
import { fmtDay, fmtMonth, fmtShort, isUpcoming, modalityLabel, timeRange } from "@/lib/format";
import type { MyConsult } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function PacientConsults() {
  const { data, error, reload } = useApi<MyConsult[]>("/consult/list_my_consults");
  const [booking, setBooking] = useState(false);

  if (!data) return <Loading error={error} onRetry={reload} />;
  const next = data.filter(isUpcoming);
  const past = data.filter((c) => !isUpcoming(c)).reverse();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>As suas consultas</h1>
          <p>Gerir agendamentos e histórico de sessões</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setBooking(true)}>
          <Plus /> Marcar nova consulta
        </button>
      </div>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-header"><h3>Próximas</h3></div>
          {next.length === 0 && <p className="empty">Não tem consultas marcadas.</p>}
          {next.map((c) => (
            <div className="appointment-card" key={c.id}>
              <div className="appointment-date">
                <div className="day">{fmtDay(c.dateTime)}</div>
                <div className="month">{fmtMonth(c.dateTime)}</div>
              </div>
              <div className="appointment-info">
                <div className="time">{timeRange(c)}</div>
                <div className="doctor">
                  {c.psy?.name ?? "À espera de psicólogo"} · {modalityLabel(c)}
                  {c.type === "Anonimato" && " · Anónima"}
                </div>
              </div>
              <ConsultActions consult={c} />
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header"><h3>Passadas</h3></div>
          {past.length === 0 && <p className="empty">Ainda não teve consultas.</p>}
          <div className="timeline">
            {past.map((c) => (
              <div className="timeline-item" key={c.id}>
                <div className="timeline-date">{fmtShort(c.dateTime)}</div>
                <div className="timeline-content">
                  <h4>
                    {c.number ? `Sessão #${c.number}` : "Consulta"} · {c.reason} <StatusPill consult={c} />
                  </h4>
                  {c.psy && <p>{c.psy.name}</p>}
                  {c.summary && <p className="pre">{c.summary}</p>}
                  {c.status === "Atendido" && (
                    <div style={{ marginTop: 8 }}><ConsultActions consult={c} /></div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {booking && <ConsultForm onClose={() => setBooking(false)} />}
    </>
  );
}
