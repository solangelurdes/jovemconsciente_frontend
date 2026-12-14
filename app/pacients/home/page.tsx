"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/components_shell/session";
import { Loading, StatusPill } from "@/components_ui/basics";
import {
  addDays, dayKey, firstName, fmtDay, fmtLong, fmtMonth, fmtShort, fmtWeekday, greeting, isUpcoming, keyToDate,
  modalityLabel, moodOf, timeRange,
} from "@/lib/format";
import type { DiaryEntry, MyConsult } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

export default function PacientHome() {
  const { user } = useSession();
  const diary = useApi<DiaryEntry[]>("/diary");
  const consults = useApi<MyConsult[]>("/consult/list_my_consults");

  if (!diary.data || !consults.data) {
    return (
      <Loading
        error={diary.error || consults.error}
        onRetry={() => {
          diary.reload();
          consults.reload();
        }}
      />
    );
  }

  const entries = diary.data.filter((e) => !e.is_draft);
  const next = consults.data.find(isUpcoming);
  const today = dayKey();
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    const moods = entries.filter((e) => dayKey(e.created_at) === key).map((e) => e.mood);
    return { key, moods, mood: moods.length ? average(moods) : null };
  });
  const weekMoods = week.flatMap((d) => d.moods);
  const weekMood = weekMoods.length ? moodOf(Math.round(average(weekMoods))) : null;

  return (
    <>
      <div className="greeting">
        <div className="date">{fmtLong()}</div>
        <h1>
          {greeting()}, {firstName(user.name)}. <em>Como está o seu coração hoje?</em>
        </h1>
      </div>

      <div className="grid grid-2 mb">
        <Link className="write-card" href="/pacients/writing">
          <h3>Escrever hoje</h3>
          <p>Registe o que sente. A sua reflexão é o primeiro passo.</p>
          <span className="cta">
            Abrir o diário <ArrowRight size={14} strokeWidth={2.5} />
          </span>
        </Link>
        <div className="card">
          <div className="card-header">
            <h3>Humor da semana</h3>
            <Link className="link" href="/pacients/history">Ver detalhes</Link>
          </div>
          <div className="mood-chart">
            {week.map(({ key, mood }) => (
              <div
                key={key}
                className={`mood-bar${mood ? "" : " none"}`}
                style={{ height: mood ? `${mood * 20}%` : 6 }}
                title={mood ? moodOf(Math.round(mood)).label : "Sem registo"}
              >
                <span>{key === today ? "Hoje" : fmtWeekday(keyToDate(key))}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-2 mb">
        <div className="card">
          <div className="card-header">
            <h3>Próxima consulta</h3>
            <Link className="link" href="/pacients/consults">Ver todas</Link>
          </div>
          {next ? (
            <div className="appointment-card">
              <div className="appointment-date">
                <div className="day">{fmtDay(next.dateTime)}</div>
                <div className="month">{fmtMonth(next.dateTime)}</div>
              </div>
              <div className="appointment-info">
                <div className="time">{timeRange(next)}</div>
                <div className="doctor">{next.psy?.name ?? "Psicólogo por atribuir"} · {modalityLabel(next)}</div>
              </div>
              {next.psy ? (
                <Link className="btn btn-outline" href={`/pacients/messages?consulta=${next.id}`}>Abrir Chat</Link>
              ) : (
                <StatusPill consult={next} />
              )}
            </div>
          ) : (
            <p className="empty">
              Não tem consultas marcadas. <Link className="link" href="/pacients/consults"><u>Marcar consulta</u></Link>
            </p>
          )}
        </div>
        <div className="card">
          <div className="card-header"><h3>Os últimos 7 dias</h3></div>
          <div className="mini-stats">
            <div>
              <div className="kpi-value">{weekMoods.length}</div>
              <div className="muted">{weekMoods.length === 1 ? "entrada escrita" : "entradas escritas"}</div>
            </div>
            <div>
              <div className="kpi-value">{weekMood?.emoji ?? "—"}</div>
              <div className="muted">{weekMood ? `humor médio: ${weekMood.label.toLowerCase()}` : "sem humor registado"}</div>
            </div>
            <div>
              <div className="kpi-value">{consults.data.filter((c) => c.status === "Atendido").length}</div>
              <div className="muted">sessões realizadas no total</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Entradas recentes</h3>
          <Link className="link" href="/pacients/history">Ver histórico completo</Link>
        </div>
        {entries.length === 0 && <p className="empty">Ainda não escreveu nenhuma entrada.</p>}
        <div className="timeline">
          {entries.slice(0, 3).map((e) => (
            <div className="timeline-item" key={e.id}>
              <div className="timeline-date">{fmtShort(e.created_at)}</div>
              <div className="timeline-content">
                <h4>{moodOf(e.mood).emoji} {e.title ?? "Sem título"}</h4>
                <p className="pre">{e.content.length > 180 ? `${e.content.slice(0, 180).trimEnd()}…` : e.content}</p>
                {e.tag && <span className="timeline-tag">{e.tag}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
