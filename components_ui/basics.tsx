"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { fileUrl } from "@/lib/api";
import { consultState, initials } from "@/lib/format";
import type { Consult } from "@/lib/types";

export function Avatar({
  name,
  photo,
  size = 36,
  alt = false,
  className = "avatar",
}: {
  name: string;
  photo?: string | null;
  size?: number;
  alt?: boolean;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null); // fotografia que já não existe no servidor
  return (
    <div
      className={`${className}${alt ? " alt" : ""}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ficheiro servido pelo backend */}
      {photo && photo !== broken ? <img src={fileUrl(photo)} alt="" onError={() => setBroken(photo)} /> : initials(name)}
    </div>
  );
}

export function StatusPill({ consult }: { consult: Consult }) {
  const { label, pill } = consultState(consult);
  return <span className={`status-pill ${pill}`}>{label}</span>;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`toggle${on ? " on" : ""}`}
      onClick={() => onChange(!on)}
    />
  );
}

// Mostra o estado de um pedido enquanto ainda não há dados
export function Loading({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  if (!error) return <p className="empty" role="status">A carregar…</p>;
  return (
    <div className="empty" role="alert">
      <p style={{ marginBottom: 12 }}>{error}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return message ? (
    <div className="form-error" role="alert">
      {message}
    </div>
  ) : null;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-header">
        <h3 id={titleId}>{title}</h3>
        <button type="button" className="close-btn" onClick={onClose} aria-label="Fechar">
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Confirm({
  title,
  text,
  action,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  action: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p style={{ marginBottom: 20 }}>{text}</p>
      <div className="form-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Voltar
        </button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>
          {action}
        </button>
      </div>
    </Modal>
  );
}
