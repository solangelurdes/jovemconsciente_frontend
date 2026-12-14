"use client";

import { createContext, useContext } from "react";
import type { Settings, User } from "@/lib/types";

type Session = {
  user: User;
  settings: Settings;
  notify: (text: string, kind?: "ok" | "error") => void;
  refreshBadges: () => void;
};

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession só pode ser usado dentro do AppShell");
  return session;
}
