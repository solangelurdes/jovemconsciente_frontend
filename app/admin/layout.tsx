import AppShell from "@/components_shell/app-shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="Admin">{children}</AppShell>;
}
