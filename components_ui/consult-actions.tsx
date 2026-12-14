"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components_shell/session";
import { apiSend, errorText } from "@/lib/api";
import { fmtLong, fmtTime } from "@/lib/format";
import type { Consult } from "@/lib/types";
import { refreshAll } from "@/lib/use-api";
import { Confirm, Field, FormError, Modal } from "./basics";

// Botões de uma consulta, conforme o perfil e o estado
export default function ConsultActions({ consult, chat = true }: { consult: Consult; chat?: boolean }) {
  const { user, notify } = useSession();
  const [open, setOpen] = useState<"cancel" | "complete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = consult.status === "Pendente";

  async function run(action: "cancel" | "complete", data?: unknown) {
    setBusy(true);
    setError("");
    try {
      const { message } = await apiSend("PUT", `/consult/${action}_consult/${consult.id}`, data);
      notify(message);
      setOpen(null);
      refreshAll();
    } catch (err) {
      if (action === "complete") setError(errorText(err));
      else notify(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="actions">
      {chat && user.role !== "Admin" && consult.psy && consult.status !== "Cancelado" && (
        <Link
          className="btn btn-outline btn-sm"
          href={`${user.role === "Psy" ? "/psy" : "/pacients"}/messages?consulta=${consult.id}`}
        >
          {pending ? "Abrir chat" : "Ver conversa"}
        </Link>
      )}
      {pending && user.role === "Psy" && (
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setOpen("complete")}>Concluir</button>
      )}
      {pending && (
        <button type="button" className="btn btn-danger btn-sm" onClick={() => setOpen("cancel")}>Cancelar</button>
      )}

      {open === "cancel" && (
        <Confirm
          title="Cancelar consulta"
          text={`A consulta de ${fmtLong(consult.dateTime).toLowerCase()}, às ${fmtTime(consult.dateTime)}, será cancelada. Esta acção não pode ser desfeita.`}
          action="Cancelar consulta"
          busy={busy}
          onConfirm={() => run("cancel")}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "complete" && (
        <Modal title="Concluir consulta" onClose={() => setOpen(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("complete", { summary: new FormData(e.currentTarget).get("summary") });
            }}
          >
            <FormError message={error} />
            <Field
              label="Resumo da sessão (opcional)"
              hint="O paciente verá este resumo. As notas privadas ficam na ficha clínica. Depois de concluir, o chat passa a só leitura."
            >
              {(id) => <textarea id={id} name="summary" maxLength={4000} />}
            </Field>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setOpen(null)}>Voltar</button>
              <button className="btn btn-gold" disabled={busy}>Concluir consulta</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
