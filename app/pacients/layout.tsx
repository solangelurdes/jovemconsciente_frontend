import AppShell from "@/components_shell/app-shell";

export default function PacientLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="Pacient">{children}</AppShell>;
}
