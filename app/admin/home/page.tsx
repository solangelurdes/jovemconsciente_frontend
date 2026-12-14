"use client";

import { Loading } from "@/components_ui/basics";
import { fmtMonth, fmtMonthYear, plural } from "@/lib/format";
import { useApi } from "@/lib/use-api";

type Count = { label: string; total: number };
type Metrics = {
  users: number;
  pacients: number;
  psys: number;
  entries: number;
  entries_month: number;
  sessions_month: number;
  requests: number;
  by_status: Count[];
  by_reason: Count[];
  series: { month: string; total: number }[];
};

const STATUS: Record<string, string> = { Pendente: "Marcadas", Atendido: "Realizadas", Cancelado: "Canceladas" };
const number = (n: number) => n.toLocaleString("pt-PT");

export default function AdminHome() {
  const { data, error, reload } = useApi<Metrics>("/admin/metrics");
  if (!data) return <Loading error={error} onRetry={reload} />;

  const max = Math.max(1, ...data.series.map((s) => s.total));
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Painel administrativo</h1>
          <p>Visão global da plataforma · {fmtMonthYear(new Date())}</p>
        </div>
      </div>

      <div className="admin-stats">
        <div className="stat-card">
          <h4>Utilizadores totais</h4>
          <div className="value">{number(data.users)}</div>
          <div className="sub">
            {plural(data.psys, "profissional", "profissionais")} · {plural(data.pacients, "paciente", "pacientes")}
          </div>
        </div>
        <div className="stat-card">
          <h4>Entradas de diário</h4>
          <div className="value" style={{ color: "var(--ai)" }}>{number(data.entries)}</div>
          <div className="sub">+{number(data.entries_month)} este mês</div>
        </div>
        <div className="stat-card">
          <h4>Sessões este mês</h4>
          <div className="value">{number(data.sessions_month)}</div>
          <div className="sub">{plural(data.requests, "pedido por atribuir", "pedidos por atribuir")}</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-header"><h3>Consultas por mês</h3></div>
          <div className="mood-chart">
            {data.series.map((s) => (
              <div
                key={s.month}
                className={`mood-bar${s.total ? "" : " none"}`}
                style={{ height: s.total ? `${(s.total / max) * 100}%` : 6 }}
                title={plural(s.total, "consulta", "consultas")}
              >
                <span style={{ whiteSpace: "nowrap" }}>{fmtMonth(s.month)} · {s.total}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Consultas por estado e motivo</h3></div>
          {data.by_status.length === 0 && <p className="empty">Ainda sem consultas.</p>}
          <Bars items={data.by_status.map((s) => ({ ...s, label: STATUS[s.label] ?? s.label }))} />
          <hr style={{ border: 0, borderTop: "1px solid var(--border)", margin: "16px 0" }} />
          <Bars items={data.by_reason} />
        </div>
      </div>
    </>
  );
}

function Bars({ items }: { items: Count[] }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return items.map((item) => (
    <div className="emotion-bar" key={item.label}>
      <div className="label">{item.label}</div>
      <div className="track"><div className="fill" style={{ width: `${(item.total / max) * 100}%` }} /></div>
      <div className="value">{item.total}</div>
    </div>
  ));
}
