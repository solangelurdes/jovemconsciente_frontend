"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useSession } from "@/components_shell/session";
import { Confirm, Loading } from "@/components_ui/basics";
import EvolutionChart from "@/components_ui/evolution-chart";
import { apiSend, errorText } from "@/lib/api";
import { addDays, dayKey, fmtDate, fmtShort, fmtTime, moodOf } from "@/lib/format";
import type { DiaryEntry } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const PERIODS = [
  { label: "30 dias", days: 30 },
  { label: "90 dias", days: 90 },
  { label: "Tudo", days: null },
];

const exportCsv = (entries: DiaryEntry[]) => {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = entries.map((e) =>
    [fmtDate(e.created_at), fmtTime(e.created_at), moodOf(e.mood).label, e.tag ?? "", e.title ?? "", e.content]
      .map(cell)
      .join(";")
  );
  // o BOM faz o Excel reconhecer os acentos
  const csv = `﻿${["Data;Hora;Humor;Tema;Título;Texto", ...rows].join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `diario-${dayKey()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

export default function HistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <History />
    </Suspense>
  );
}

function History() {
  const { notify } = useSession();
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const { data, error, reload } = useApi<DiaryEntry[]>("/diary");
  const [period, setPeriod] = useState(PERIODS[0]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<DiaryEntry | null>(null);
  const [busy, setBusy] = useState(false);

  if (!data) return <Loading error={error} onRetry={reload} />;

  const from = period.days ? addDays(dayKey(), 1 - period.days) : "";
  const inPeriod = data.filter((e) => dayKey(e.created_at) >= from);
  const published = inPeriod.filter((e) => !e.is_draft);
  // uma pesquisa percorre todo o diário, não só o período escolhido
  const shown = q
    ? data.filter((e) => `${e.title ?? ""} ${e.content} ${e.tag ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    : inPeriod;

  async function remove() {
    setBusy(true);
    try {
      await apiSend("DELETE", `/diary/${toDelete!.id}`);
      notify("Entrada apagada");
      setToDelete(null);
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
          <h1>O seu percurso</h1>
          <p>Uma visão cronológica do seu acompanhamento</p>
        </div>
        <button type="button" className="btn btn-outline" disabled={!data.length} onClick={() => exportCsv(data)}>
          <Download /> Exportar
        </button>
      </div>

      {q ? (
        <div className="filters">
          <button type="button" className="filter-chip active" onClick={() => router.push("/pacients/history")}>
            Pesquisa: {q} ✕
          </button>
        </div>
      ) : (
        <>
          <div className="filters">
            {PERIODS.map((p) => (
              <button
                key={p.label}
                type="button"
                aria-pressed={p === period}
                className={`filter-chip${p === period ? " active" : ""}`}
                onClick={() => setPeriod(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="card mb">
            <div className="card-header">
              <h3>Evolução emocional · {period.days ? `últimos ${period.days} dias` : "desde o início"}</h3>
            </div>
            <EvolutionChart entries={published} days={period.days} />
          </div>
        </>
      )}

      <div className="card">
        <div className="card-header"><h3>Entradas do diário</h3></div>
        {shown.length === 0 && (
          <p className="empty">
            {q ? "Nenhuma entrada encontrada." : "Sem entradas neste período."}{" "}
            <Link href="/pacients/writing"><u>Escrever hoje</u></Link>
          </p>
        )}
        <div className="timeline">
          {shown.map((e) => {
            const open = openId === e.id;
            return (
              <div className="timeline-item" key={e.id}>
                <div className="timeline-date">{fmtShort(e.created_at)}</div>
                <div className="timeline-content">
                  <h4>
                    <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : e.id)}>
                      {moodOf(e.mood).emoji} {e.title ?? "Sem título"}
                    </button>
                  </h4>
                  <p className="pre">
                    {open || e.content.length <= 180 ? e.content : `${e.content.slice(0, 180).trimEnd()}…`}
                  </p>
                  <div className="actions">
                    {e.is_draft && <span className="timeline-tag">Rascunho</span>}
                    {e.tag && <span className="timeline-tag">{e.tag}</span>}
                    {e.shared && <span className="timeline-tag">Partilhada</span>}
                  </div>
                  {open && (
                    <div className="actions" style={{ marginTop: 12 }}>
                      <Link className="btn btn-outline btn-sm" href={`/pacients/writing?entrada=${e.id}`}>Editar</Link>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setToDelete(e)}>Apagar</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {toDelete && (
        <Confirm
          title="Apagar entrada"
          text="A entrada será apagada definitivamente."
          action="Apagar"
          busy={busy}
          onConfirm={remove}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
