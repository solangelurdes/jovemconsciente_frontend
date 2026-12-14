"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSession } from "@/components_shell/session";
import { FormError, Loading, Toggle } from "@/components_ui/basics";
import { apiSend, errorText } from "@/lib/api";
import { fmtLong, fmtTime, MOODS, TAGS } from "@/lib/format";
import type { DiaryEntry } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function WritingPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Writing />
    </Suspense>
  );
}

function Writing() {
  const id = Number(useSearchParams().get("entrada"));
  const { data, error, reload } = useApi<DiaryEntry[]>("/diary");
  if (!data) return <Loading error={error} onRetry={reload} />;

  const entry = data.find((e) => e.id === id);
  if (id && !entry) return <Loading error="Esta entrada já não existe." />;
  return <Editor key={id} entry={entry} />;
}

function Editor({ entry }: { entry?: DiaryEntry }) {
  const { notify } = useSession();
  const router = useRouter();
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState(entry?.mood ?? 3);
  const [tag, setTag] = useState(entry?.tag ?? "");
  const [shared, setShared] = useState(entry?.shared ?? false);
  const [openedAt] = useState(() => new Date());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const when = entry?.created_at ?? openedAt;
  const dirty = !busy && (content !== (entry?.content ?? "") || title !== (entry?.title ?? ""));

  // evita perder o texto ao fechar ou recarregar o separador
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(is_draft: boolean) {
    setBusy(true);
    setError("");
    try {
      await apiSend(entry ? "PUT" : "POST", entry ? `/diary/${entry.id}` : "/diary", {
        title, content, mood, tag, shared, is_draft,
      });
      notify(is_draft ? "Rascunho guardado" : "Entrada guardada");
      router.push("/pacients/history");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="writing-view">
      <div className="writing-toolbar">
        <div className="writing-date">{fmtLong(when)} · {fmtTime(when)}</div>
        <div className="mood-selector" role="radiogroup" aria-label="Como se sente?">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={mood === m.value}
              aria-label={m.label}
              title={m.label}
              className={`mood-emoji${mood === m.value ? " selected" : ""}`}
              onClick={() => setMood(m.value)}
            >
              {m.emoji}
            </button>
          ))}
        </div>
      </div>

      <div className="writing-editor">
        <input
          className="entry-title"
          value={title}
          maxLength={120}
          placeholder="Título (opcional)"
          aria-label="Título"
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          value={content}
          maxLength={15000}
          placeholder="Comece a escrever. Não há certo ou errado — apenas o que sente."
          aria-label="Texto da entrada"
          onChange={(e) => setContent(e.target.value)}
        />
      </div>

      <div className="filters" style={{ margin: "20px 0 0" }}>
        {TAGS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tag === t}
            className={`filter-chip${tag === t ? " active" : ""}`}
            onClick={() => setTag(tag === t ? "" : t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="share-toggle">
        <div className="label">
          Partilhar esta entrada com o meu psicólogo
          <div className="muted">{shared ? "O seu psicólogo poderá lê-la na sua ficha." : "Só você pode ler esta entrada."}</div>
        </div>
        <Toggle on={shared} onChange={setShared} label="Partilhar esta entrada com o meu psicólogo" />
      </div>

      <div className="writing-actions">
        <div className="char-count">{content.length} caracteres</div>
        <div className="actions">
          {(!entry || entry.is_draft) && (
            <button type="button" className="btn btn-outline" disabled={busy || !content.trim()} onClick={() => save(true)}>
              Guardar rascunho
            </button>
          )}
          <button type="button" className="btn btn-gold" disabled={busy || !content.trim()} onClick={() => save(false)}>
            Guardar entrada
          </button>
        </div>
      </div>
      <div style={{ marginTop: 16 }}><FormError message={error} /></div>
    </div>
  );
}
