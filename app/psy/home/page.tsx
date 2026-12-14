"use client";

import { Inbox, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { Loading } from "@/components_ui/basics";
import ConsultForm from "@/components_ui/consult-form";
import { apiSend, errorText } from "@/lib/api";
import { dayKey, fmtShort, fmtTime, greeting, isUpcoming, modalityLabel, plural } from "@/lib/format";
import type { Consult, MyConsult, PacientSummary } from "@/lib/types";
import { refreshAll, useApi } from "@/lib/use-api";

type Dashboard = {
  pacients: number;
  new_pacients: number;
  sessions_week: number;
  sessions_last_week: number;
  attendance: number | null;
};

export default function PsyHome() {
  const { user, notify, refreshBadges } = useSession();
  const stats = useApi<Dashboard>("/psy/dashboard");
  const consults = useApi<MyConsult[]>("/consult/list_my_consults");
  const requests = useApi<Consult[]>("/consult/list_consults");
  const pacients = useApi<PacientSummary[]>("/psy/pacients");
  const [booking, setBooking] = useState(false);
  const [accepting, setAccepting] = useState<number | null>(null);

  if (!stats.data || !consults.data || !requests.data || !pacients.data) {
    return <Loading error={stats.error || consults.error || requests.error || pacients.error} onRetry={refreshAll} />;
  }

  const today = consults.data.filter((c) => c.status !== "Cancelado" && dayKey(c.dateTime) === dayKey());
  const diff = stats.data.sessions_week - stats.data.sessions_last_week;

  async function accept(id: number) {
    setAccepting(id);
    try {
      const { message } = await apiSend("PUT", `/consult/assum_consult/${id}`);
      notify(message);
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setAccepting(null);
      refreshAll();
      refreshBadges();
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user.display_name}</h1>
          <p>
            Tem {plural(today.length, "consulta", "consultas")} hoje e{" "}
            {plural(requests.data.length, "pedido por atribuir", "pedidos por atribuir")}
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setBooking(true)}>
          <Plus /> Nova consulta
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <div className="kpi-label">Pacientes</div>
          <div className="kpi-value">{stats.data.pacients}</div>
          {stats.data.new_pacients > 0 && <div className="kpi-trend up">↑ {plural(stats.data.new_pacients, "novo", "novos")} este mês</div>}
        </div>
        <div className="kpi">
          <div className="kpi-label">Sessões esta semana</div>
          <div className="kpi-value">{stats.data.sessions_week}</div>
          <div className={`kpi-trend${diff > 0 ? " up" : diff < 0 ? " down" : ""}`}>
            {diff === 0 ? "Igual à semana anterior" : `${diff > 0 ? "↑" : "↓"} ${Math.abs(diff)} vs semana anterior`}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pedidos por atribuir</div>
          <div className="kpi-value" style={{ color: "var(--ai)" }}>{requests.data.length}</div>
          {requests.data.length > 0 && <div className="kpi-trend">Requerem atenção</div>}
        </div>
        <div className="kpi">
          <div className="kpi-label">Consultas realizadas</div>
          <div className="kpi-value">{stats.data.attendance === null ? "—" : `${stats.data.attendance}%`}</div>
          <div className="kpi-trend">{stats.data.attendance === null ? "Ainda sem dados" : "Face às canceladas"}</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-header">
            <h3>Agenda de hoje</h3>
            <Link className="link" href="/psy/agenda">Ver agenda</Link>
          </div>
          {today.length === 0 && <p className="empty">Sem consultas hoje.</p>}
          {today.map((c) => (
            <div className={`schedule-item ${isUpcoming(c) ? "confirmed" : c.status === "Atendido" ? "done" : "pending"}`} key={c.id}>
              <div className="schedule-time">{fmtTime(c.dateTime)}</div>
              <div className="schedule-info">
                <div className="patient">{c.pacient.name}</div>
                <div className="type">{c.number ? `Sessão #${c.number}` : "Consulta"} · {modalityLabel(c)}</div>
              </div>
              <Link className="btn btn-outline btn-sm" href={`/psy/messages?consulta=${c.id}`}>Chat</Link>
            </div>
          ))}
        </div>

        <div className="card" style={{ background: "linear-gradient(135deg, var(--ai-soft), var(--white))" }}>
          <div className="card-header"><h3>Pedidos por atribuir</h3></div>
          {requests.data.length === 0 && <p className="empty">Não há pedidos à espera.</p>}
          {requests.data.map((c) => (
            <div className="alert-item" style={{ cursor: "default", alignItems: "center" }} key={c.id}>
              <div className="alert-icon"><Inbox size={16} /></div>
              <div className="alert-content">
                <div className="name">{c.pacient.name}</div>
                <div className="msg">
                  {c.reason} · {fmtShort(c.dateTime)}, {fmtTime(c.dateTime)} · {c.duration} min · {modalityLabel(c)}
                </div>
              </div>
              <button type="button" className="btn btn-ai btn-sm" disabled={accepting !== null} onClick={() => accept(c.id)}>
                Aceitar
              </button>
            </div>
          ))}
        </div>
      </div>

      {booking && <ConsultForm pacients={pacients.data} onClose={() => setBooking(false)} />}
    </>
  );
}
