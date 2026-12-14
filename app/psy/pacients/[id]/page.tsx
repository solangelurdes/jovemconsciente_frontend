"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { Avatar, Field, FormError, Loading, Modal, StatusPill } from "@/components_ui/basics";
import ConsultActions from "@/components_ui/consult-actions";
import ConsultForm from "@/components_ui/consult-form";
import { apiSend, errorText } from "@/lib/api";
import { age, fmtMonthYear, fmtShort, fmtTime, isUpcoming, modalityLabel, moodOf, plural } from "@/lib/format";
import type { PacientFile } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const TABS = ["Resumo", "Sessões", "Diário partilhado"];

export default function PacientFilePage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<PacientFile>(`/psy/pacients/${id}`);
  const [tab, setTab] = useState(TABS[0]);
  const [editing, setEditing] = useState(false);
  const [booking, setBooking] = useState(false);

  if (!data) return <Loading error={error} onRetry={reload} />;

  const years = age(data.birth_date);
  // a lista vem da mais recente para a mais antiga
  const next = data.consults.filter(isUpcoming).at(-1);

  return (
    <>
      <div className="patient-header">
        <Avatar className="patient-avatar" name={data.name} photo={data.photo} size={72} />
        <div className="patient-meta">
          <h2>{data.name}</h2>
          <div className="info">
            {years !== null && <span>{years} anos</span>}
            <span>Desde {fmtMonthYear(data.since).toLowerCase()}</span>
            <span>{plural(data.sessions, "sessão realizada", "sessões realizadas")}</span>
            {data.next && <span>Próxima: {fmtShort(data.next)}, {fmtTime(data.next)}</span>}
          </div>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>Editar ficha</button>
          {next ? (
            <Link className="btn btn-gold" href={`/psy/messages?consulta=${next.id}`}>Iniciar sessão</Link>
          ) : (
            <button type="button" className="btn btn-gold" onClick={() => setBooking(true)}>Marcar consulta</button>
          )}
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            className={`tab${t === tab ? " active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* escondido em vez de desmontado, para não perder notas por guardar ao mudar de separador */}
      <div hidden={tab !== "Resumo"}>
        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Informação clínica</h3>
            <div style={{ display: "grid", gap: 12, fontSize: 13 }}>
              <Info label="Motivo de consulta" value={data.record.reason || data.reason} />
              <Info label="Abordagem" value={data.record.approach} />
              <Info label="Contacto" value={`${data.phone} · ${data.email}`} />
              <Info label="Morada" value={data.address} />
            </div>
          </div>
          <Notes key={data.id} id={data.id} initial={data.record.notes} />
        </div>
      </div>

      {tab === "Sessões" && (
        <div className="card">
          {data.consults.length === 0 && <p className="empty">Ainda sem consultas.</p>}
          <div className="timeline">
            {data.consults.map((c) => (
              <div className="timeline-item" key={c.id}>
                <div className="timeline-date">{fmtShort(c.dateTime)}<br />{fmtTime(c.dateTime)}</div>
                <div className="timeline-content">
                  <h4>{c.number ? `Sessão #${c.number}` : "Consulta"} · {c.reason} <StatusPill consult={c} /></h4>
                  <p>{modalityLabel(c)} · {c.duration} min</p>
                  {c.notes && <p className="pre">Pedido: {c.notes}</p>}
                  {c.summary && <p className="pre">Resumo: {c.summary}</p>}
                  <div style={{ marginTop: 8 }}><ConsultActions consult={c} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Diário partilhado" && (
        <div className="card">
          {data.entries.length === 0 && <p className="empty">O paciente ainda não partilhou nenhuma entrada do diário.</p>}
          <div className="timeline">
            {data.entries.map((e) => (
              <div className="timeline-item" key={e.id}>
                <div className="timeline-date">{fmtShort(e.created_at)}</div>
                <div className="timeline-content">
                  <h4>{e.title ?? "Sem título"}</h4>
                  <p className="pre">{e.content}</p>
                  <div className="actions">
                    <span className="timeline-tag">{moodOf(e.mood).emoji} {moodOf(e.mood).label}</span>
                    {e.tag && <span className="timeline-tag">{e.tag}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editing && <RecordModal file={data} onClose={() => setEditing(false)} onSaved={reload} />}
      {booking && <ConsultForm pacients={[data]} pacientId={data.id} onClose={() => setBooking(false)} />}
    </>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="pre">
      <strong style={{ color: "var(--text-muted)", fontWeight: 500 }}>{label}:</strong>
      <br />
      {value || "Por preencher"}
    </div>
  );
}

function Notes({ id, initial }: { id: number; initial: string }) {
  const { notify } = useSession();
  const [saved, setSaved] = useState(initial);
  const [notes, setNotes] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await apiSend("PUT", `/psy/pacients/${id}/record`, { notes });
      setSaved(notes);
      notify("Notas guardadas");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: 16 }}>Notas do psicólogo</h3>
      <div className="form-group">
        <textarea
          style={{ minHeight: 200, fontSize: 13, lineHeight: 1.6 }}
          value={notes}
          maxLength={15000}
          aria-label="Notas do psicólogo"
          placeholder="Notas privadas: só você as vê."
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-gold" disabled={busy || notes === saved} onClick={save}>
          {notes === saved ? "Guardado" : "Guardar notas"}
        </button>
      </div>
    </div>
  );
}

function RecordModal({ file, onClose, onSaved }: { file: PacientFile; onClose: () => void; onSaved: () => void }) {
  const { notify } = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { message } = await apiSend(
        "PUT",
        `/psy/pacients/${file.id}/record`,
        Object.fromEntries(new FormData(e.currentTarget))
      );
      notify(message);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Editar ficha" onClose={onClose}>
      <form onSubmit={submit}>
        <FormError message={error} />
        <Field label="Motivo de consulta">
          {(id) => <textarea id={id} name="reason" maxLength={4000} defaultValue={file.record.reason || file.reason || ""} />}
        </Field>
        <Field label="Abordagem">
          {(id) => (
            <input id={id} name="approach" maxLength={190} placeholder="Ex.: Terapia cognitivo-comportamental" defaultValue={file.record.approach} />
          )}
        </Field>
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-gold" disabled={busy}>Guardar ficha</button>
        </div>
      </form>
    </Modal>
  );
}
