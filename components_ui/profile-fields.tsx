import { dayKey, PROVINCES } from "@/lib/format";
import { Field } from "./basics";

// Campos comuns ao registo público e à criação de contas
export default function ProfileFields({ role, passwordHint }: { role: string; passwordHint?: string }) {
  return (
    <>
      <Field label="Nome completo">{(id) => <input id={id} name="name" autoComplete="name" required />}</Field>
      <div className="form-row">
        <Field label="Email">{(id) => <input id={id} name="email" type="email" autoComplete="email" required />}</Field>
        <Field label="Palavra-passe" hint={passwordHint ?? "Pelo menos 8 caracteres."}>
          {(id) => <input id={id} name="password" type="password" autoComplete="new-password" minLength={8} required />}
        </Field>
        {role !== "Admin" && (
          <>
            <Field label="Contacto">
              {(id) => <input id={id} name="phone" type="tel" placeholder="+258 8X XXX XXXX" required />}
            </Field>
            <Field label="Morada">
              {(id) => (
                <select id={id} name="address" defaultValue="" required>
                  <option value="">Seleccionar…</option>
                  {PROVINCES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Género">
              {(id) => (
                <select id={id} name="gender" defaultValue="" required>
                  <option value="">Seleccionar…</option>
                  <option>Feminino</option>
                  <option>Masculino</option>
                </select>
              )}
            </Field>
          </>
        )}
        {role === "Pacient" && (
          <Field label="Data de nascimento">
            {(id) => <input id={id} name="birth_date" type="date" max={dayKey()} />}
          </Field>
        )}
      </div>
    </>
  );
}
