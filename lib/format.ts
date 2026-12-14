import type { Consult } from "./types";

const timeZone = "Africa/Maputo";
const format = (date: string | Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-PT", { timeZone, ...options }).format(new Date(date));

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// "2026-12-14" no fuso de Maputo: serve de chave para comparar dias
export const dayKey = (date: string | Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(date)
  );

export const addDays = (key: string, days: number) => {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const keyToDate = (key: string) => new Date(`${key}T12:00:00Z`);

export const fmtTime = (date: string | Date) => format(date, { hour: "2-digit", minute: "2-digit" });
export const fmtDay = (date: string) => format(date, { day: "2-digit" });
export const fmtMonth = (date: string) => format(date, { month: "short" }).replace(".", "");
export const fmtShort = (date: string | Date) => `${fmtDay(new Date(date).toISOString())} ${capitalize(fmtMonth(new Date(date).toISOString()))}`;
export const fmtDate = (date: string | Date) => format(date, { day: "2-digit", month: "2-digit", year: "numeric" });
export const fmtWeekday = (date: string | Date) => capitalize(format(date, { weekday: "short" }).replace(".", "").slice(0, 3));
export const fmtMonthYear = (date: string | Date) => capitalize(format(date, { month: "long", year: "numeric" }));
export const fmtLong = (date: string | Date = new Date()) =>
  capitalize(format(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));

export const greeting = () => {
  const hour = Number(format(new Date(), { hour: "2-digit", hourCycle: "h23" }).replace(/\D/g, ""));
  return hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
};

export const firstName = (name: string) => name.split(" ")[0];

export const initials = (name: string) => {
  const parts = name.replace(/^dra?\.?\s/i, "").split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

export const age = (birth: string | null) => {
  if (!birth) return null;
  const today = dayKey();
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - (today.slice(5) < birth.slice(5) ? 1 : 0);
};

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const endOf = (c: Consult) => new Date(new Date(c.dateTime).getTime() + c.duration * 60000);
export const isUpcoming = (c: Consult) => c.status === "Pendente" && endOf(c) >= new Date();
export const modalityLabel = (c: Consult) => (c.modality === "Chat" ? "Chat online" : "Presencial");
export const timeRange = (c: Consult) => `${fmtTime(c.dateTime)} — ${fmtTime(endOf(c))}`;

export const consultState = (c: Consult): { label: string; pill: string } => {
  if (c.status === "Atendido") return { label: "Realizada", pill: "done" };
  if (c.status === "Cancelado") return { label: "Cancelada", pill: "inactive" };
  if (!c.psy) return { label: "Por atribuir", pill: "pending" };
  return isUpcoming(c) ? { label: "Confirmada", pill: "active" } : { label: "Por concluir", pill: "pending" };
};

export const MOODS = [
  { value: 1, emoji: "😞", label: "Muito mal" },
  { value: 2, emoji: "😕", label: "Mal" },
  { value: 3, emoji: "😐", label: "Neutro" },
  { value: 4, emoji: "🙂", label: "Bem" },
  { value: 5, emoji: "😊", label: "Muito bem" },
];
export const moodOf = (value: number) => MOODS[value - 1];

export const TAGS = ["Reflexão", "Relações", "Trabalho", "Escola", "Família", "Saúde", "Gratidão", "Outro"];
export const PROVINCES = [
  "Maputo Cidade", "Maputo Provincia", "Gaza", "Inhambane", "Manica", "Sofala",
  "Zambezia", "Tete", "Nampula", "Cabo Delgado", "Niassa",
];
