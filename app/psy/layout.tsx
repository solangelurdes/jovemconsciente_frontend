import AppShell from "@/components_shell/app-shell";

export default function PsyLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="Psy">{children}</AppShell>;
}
