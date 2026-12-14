import { addDays, dayKey, fmtShort, keyToDate } from "@/lib/format";
import type { DiaryEntry } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;

// Humor médio por dia, de 1 a 5
export default function EvolutionChart({ entries, days }: { entries: DiaryEntry[]; days: number | null }) {
  const byDay = new Map<string, number[]>();
  entries.forEach((e) => {
    const key = dayKey(e.created_at);
    byDay.set(key, [...(byDay.get(key) ?? []), e.mood]);
  });
  const keys = [...byDay.keys()].sort();
  if (keys.length < 2) {
    return <p className="empty">O gráfico aparece quando houver entradas em pelo menos dois dias deste período.</p>;
  }

  const today = dayKey();
  const first = days ? addDays(today, 1 - days) : keys[0];
  const span = Math.max(1, (keyToDate(today).getTime() - keyToDate(first).getTime()) / DAY);
  const points = keys.map((key) => {
    const moods = byDay.get(key)!;
    const mood = moods.reduce((a, b) => a + b, 0) / moods.length;
    return {
      key,
      x: ((keyToDate(key).getTime() - keyToDate(first).getTime()) / DAY / span) * 600,
      y: 130 - ((mood - 1) / 4) * 120,
    };
  });
  const line = points.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ");

  return (
    <>
      <div className="evolution-chart">
        <svg viewBox="0 0 600 140" preserveAspectRatio="none" role="img" aria-label="Evolução do humor ao longo do tempo">
          <defs>
            <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6B46C1" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#6B46C1" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L ${points[points.length - 1].x} 140 L ${points[0].x} 140 Z`} fill="url(#grad)" />
          <path
            d={line}
            stroke="#6B46C1"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="evolution-axis">
        <span>{fmtShort(keyToDate(first))}</span>
        <span>Mais alto = melhor humor</span>
        <span>Hoje</span>
      </div>
    </>
  );
}
