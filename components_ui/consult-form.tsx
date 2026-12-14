"use client";

import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { apiSend, errorText } from "@/lib/api";
import { dayKey } from "@/lib/format";
import type { AdminUser, Consult } from "@/lib/types";
import { refreshAll } from "@/lib/use-api";
import { Field, FormError, Modal } from "./basics";

const REASONS = ["Ansiedade", "Depressão", "Insónia", "Vícios", "Outro"];

type Option = { id: number; name: string };

export const toOptions = (users: AdminUser[] | null, role: string): Option[] =>
  (users ?? [])
    .filter((u) => u.role === role && u.status === "active" && u.profile_id)
    .map((u) => ({ id: u.profile_id!, name: u.name }));

// Marcação de consulta para os três perfis: o psicólogo e o admin escolhem também o paciente
export default function ConsultForm({
  pacients,
  psys,
  pacientId,
  onClose,
}: {
  pacients?: Option[];
  psys?: Option[];
  pacientId?: number;
  onClose: () => void;
}) {
  const { user, settings, notify } = useSession();
  const [type, setType] = useState("Normal");
  const [psyId, setPsyId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isPacient = user.role === "Pacient";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { message } = await apiSend<{ message: string; consultation: Consult }>("POST", "/consult/add_consult", {
        type: "Normal",
        modality: "Chat",
        ...Object.fromEntries(new FormData(e.currentTarget)),
      });
      notify(message);
      refreshAll();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Marcar consulta" onClose={onClose}>
      <form onSubmit={submit}>
        <FormError message={error} />

        {pacients && (
          <Field label="Paciente" hint={pacients.length ? undefined : "Ainda não tem pacientes."}>
            {(id) => (
              <select id={id} name="pacient_id" defaultValue={pacientId ?? ""} required>
                <option value="">Seleccionar…</option>
                {pacients.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
          </Field>
        )}
        {psys && (
          <Field label="Psicólogo">
            {(id) => (
              <select id={id} name="psy_id" value={psyId} onChange={(e) => setPsyId(e.target.value)}>
                <option value="">Atribuir automaticamente</option>
                {psys.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
          </Field>
        )}

        <Field label="Motivo">
          {(id) => (
            <select id={id} name="reason" defaultValue="" required>
              <option value="">Seleccionar…</option>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
        </Field>

        <div className="form-row">
          <Field label="Data">{(id) => <input id={id} name="date" type="date" min={dayKey()} required />}</Field>
          <Field label="Hora">{(id) => <input id={id} name="time" type="time" required />}</Field>
          <Field label="Duração">
            {(id) => (
              <select id={id} name="time_to_take" defaultValue={settings.default_duration}>
                {[30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>{m} minutos</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Modalidade">
            {(id) => (
              <select id={id} name="modality" key={type} disabled={type === "Anonimato"}>
                <option value="Chat">Chat online</option>
                <option value="Presencial">Presencial</option>
              </select>
            )}
          </Field>
          {isPacient && (
            <Field
              label="Identificação"
              hint={type === "Anonimato" ? "O psicólogo não verá o seu nome nem a sua fotografia." : undefined}
            >
              {(id) => (
                <select id={id} name="type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="Normal">Com o meu nome</option>
                  <option value="Anonimato">Anónima</option>
                </select>
              )}
            </Field>
          )}
          {(isPacient || (psys && !psyId)) && (
            <Field label="Psicólogo preferido">
              {(id) => (
                <select id={id} name="gender_pref">
                  <option value="Sem preferencia">Sem preferência</option>
                  <option value="Feminino">Mulher</option>
                  <option value="Masculino">Homem</option>
                </select>
              )}
            </Field>
          )}
        </div>

        {user.role !== "Admin" && (
          <Field label="Descrição (opcional)">
            {(id) => <textarea id={id} name="notes" maxLength={2000} placeholder="O que gostaria de abordar nesta consulta?" />}
          </Field>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-gold" disabled={busy}>{busy ? "A marcar…" : "Marcar consulta"}</button>
        </div>
      </form>
    </Modal>
  );
}
