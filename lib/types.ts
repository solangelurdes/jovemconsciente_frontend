export type Role = "Pacient" | "Psy" | "Admin";

export type User = {
  id: number;
  role: Role;
  email: string;
  name: string;
  display_name: string;
  photo: string | null;
  phone: string | null;
  address: string | null;
  gender: string | null;
  birth_date: string | null;
};

export type Settings = {
  platform_name: string;
  default_duration: number;
  allow_registration: boolean;
};

export type Badges = {
  messages: number;
  requests: number;
  next: { id: number; dateTime: string } | null;
};

export type Person = { id: number | null; name: string; photo: string | null };

export type Consult = {
  id: number;
  dateTime: string;
  duration: number;
  status: "Pendente" | "Atendido" | "Cancelado";
  type: "Normal" | "Anonimato";
  modality: "Chat" | "Presencial";
  reason: string;
  psy: Person | null;
  pacient: Person;
  notes?: string | null;
  summary?: string | null;
  number?: number | null;
};

export type MyConsult = Consult & {
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
};

export type Message = {
  id: number;
  content: string;
  sender_role: Role;
  timestamp: string;
  consultation_id: number;
};

export type DiaryEntry = {
  id: number;
  title: string | null;
  content: string;
  mood: number;
  tag: string | null;
  is_draft: boolean;
  shared: boolean;
  created_at: string;
};

export type PacientSummary = {
  id: number;
  name: string;
  email: string;
  phone: string;
  gender: string;
  address: string;
  photo: string | null;
  birth_date: string | null;
  since: string;
  sessions: number;
  next: string | null;
  active: boolean;
  reason: string | null;
};

export type PacientFile = PacientSummary & {
  record: { reason: string; approach: string; notes: string };
  consults: Consult[];
  entries: DiaryEntry[];
};

export type AdminUser = {
  id: number;
  profile_id: number | null;
  name: string;
  email: string;
  phone: string | null;
  photo: string | null;
  role: Role;
  status: "active" | "inactive";
  created_at: string;
};
