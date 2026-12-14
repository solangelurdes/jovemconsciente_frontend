"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loading, StatusPill } from "@/components_ui/basics";
import ConsultActions from "@/components_ui/consult-actions";
import ConsultForm from "@/components_ui/consult-form";
import { addDays, dayKey, fmtLong, fmtMonthYear, fmtTime, isUpcoming, keyToDate, modalityLabel } from "@/lib/format";
import type { MyConsult, PacientSummary } from "@/lib/types";
import { refreshAll, useApi } from "@/lib/use-api";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const shiftMonth = (month: string, by: number) => {
  const date = keyToDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
};

// Semanas completas (segunda a domingo) que cobrem o mês
const monthDays = (month: string) => {
  const first = `${month}-01`;
  const lead = (keyToDate(first).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => addDays(first, i - lead));
};

const tone = (c: MyConsult) => (c.status === "Atendido" ? "done" : isUpcoming(c) ? "confirmed" : "pending");

export default function Agenda() {
  const consults = useApi<MyConsult[]>("/consult/list_my_consults");
  const pacients = useApi<PacientSummary[]>("/psy/pacients");
  const today = dayKey();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [booking, setBooking] = useState(false);

  if (!consults.data || !pacients.data) {
    return <Loading error={consults.error || pacients.error} onRetry={refreshAll} />;
  }

  const byDay = new Map<string, MyConsult[]>();
  consults.data.forEach((c) => {
    const key = dayKey(c.dateTime);
    byDay.set(key, [...(byDay.get(key) ?? []), c]);
  });
  const dayConsults = byDay.get(selected) ?? [];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Agenda</h1>
          <p>As suas consultas por mês</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setBooking(true)}>
          <Plus /> Nova consulta
        </button>
      </div>

      <div className="agenda-layout">
        <div>
          <div className="cal-nav" style={{ marginBottom: 12 }}>
            <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
              <ChevronLeft />
            </button>
            <h3 aria-live="polite">{fmtMonthYear(keyToDate(`${month}-01`))}</h3>
            <button type="button" className="icon-btn" aria-label="Mês seguinte" onClick={() => setMonth(shiftMonth(month, 1))}>
              <ChevronRight />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setMonth(today.slice(0, 7));
                setSelected(today);
              }}
            >
              Hoje
            </button>
          </div>
          <div className="calendar-grid" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
            {WEEKDAYS.map((d) => (
              <div className="cal-header" key={d}>{d}</div>
            ))}
            {monthDays(month).map((key) => {
              const events = (byDay.get(key) ?? []).filter((c) => c.status !== "Cancelado");
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`${fmtLong(keyToDate(key))}, ${events.length} consultas`}
                  aria-pressed={key === selected}
                  className={`cal-day${key.startsWith(month) ? "" : " other"}${key === today ? " today" : ""}${key === selected ? " selected" : ""}`}
                  onClick={() => setSelected(key)}
                >
                  <div className="num">{Number(key.slice(8))}</div>
                  {events.slice(0, 2).map((c) => (
                    <div className={`cal-event ${tone(c)}`} key={c.id}>{fmtTime(c.dateTime)} {c.pacient.name}</div>
                  ))}
                  {events.length > 2 && <div className="muted" style={{ fontSize: 10 }}>+{events.length - 2}</div>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ alignSelf: "start" }}>
          <div className="card-header"><h3>{fmtLong(keyToDate(selected))}</h3></div>
          {dayConsults.length === 0 && <p className="empty">Sem consultas neste dia.</p>}
          {dayConsults.map((c) => (
            <div className={`schedule-item ${c.status === "Cancelado" ? "done" : tone(c)}`} key={c.id}>
              <div className="schedule-time">{fmtTime(c.dateTime)}</div>
              <div className="schedule-info">
                <div className="patient">
                  {c.pacient.id ? <Link href={`/psy/pacients/${c.pacient.id}`}>{c.pacient.name}</Link> : c.pacient.name}
                </div>
                <div className="type">{c.reason} · {c.duration} min · {modalityLabel(c)}</div>
              </div>
              <StatusPill consult={c} />
              {c.notes && <p className="muted pre" style={{ width: "100%" }}>{c.notes}</p>}
              <ConsultActions consult={c} />
            </div>
          ))}
        </div>
      </div>

      {booking && <ConsultForm pacients={pacients.data} onClose={() => setBooking(false)} />}
    </>
  );
}
