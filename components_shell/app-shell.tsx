"use client";

import {
  Bell,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  Clock,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Settings as SettingsIcon,
  SquarePen,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, Loading } from "@/components_ui/basics";
import { ApiError, apiFetch, apiSend, errorText } from "@/lib/api";
import { fmtTime, plural } from "@/lib/format";
import { closeSocket, getSocket } from "@/lib/socket";
import type { Badges, Role, Settings, User } from "@/lib/types";
import { refreshAll } from "@/lib/use-api";
import AccountModal from "./account-modal";
import { SessionContext } from "./session";

type NavItem = { name: string; href: string; icon: LucideIcon; badge?: "messages" | "requests" };

const ROLES: Record<
  Role,
  { label: string; section: string; search: { href: string; placeholder: string }; help: string; nav: NavItem[] }
> = {
  Pacient: {
    label: "Paciente",
    section: "Pessoal",
    search: { href: "/pacients/history", placeholder: "Pesquisar nas suas entradas…" },
    help: "Escreva no diário quando quiser: só o seu psicólogo vê as entradas que decidir partilhar. Cada consulta tem a sua conversa em Mensagens. As mensagens não são acompanhadas 24 horas por dia: numa emergência, contacte os serviços de urgência mais próximos.",
    nav: [
      { name: "Início", href: "/pacients/home", icon: Home },
      { name: "Escrever hoje", href: "/pacients/writing", icon: SquarePen },
      { name: "Mensagens", href: "/pacients/messages", icon: MessageCircle, badge: "messages" },
      { name: "Histórico", href: "/pacients/history", icon: Clock },
      { name: "Consultas", href: "/pacients/consults", icon: CalendarDays },
    ],
  },
  Psy: {
    label: "Psicólogo",
    section: "Clínica",
    search: { href: "/psy/pacients", placeholder: "Pesquisar pacientes…" },
    help: "No Painel aceita pedidos sem psicólogo atribuído. Na Agenda conclui ou cancela consultas. Na ficha de cada paciente regista notas privadas e vê as entradas de diário que o paciente partilhou consigo.",
    nav: [
      { name: "Painel", href: "/psy/home", icon: Home, badge: "requests" },
      { name: "Pacientes", href: "/psy/pacients", icon: Users },
      { name: "Mensagens", href: "/psy/messages", icon: MessageCircle, badge: "messages" },
      { name: "Agenda", href: "/psy/agenda", icon: CalendarDays },
    ],
  },
  Admin: {
    label: "Administrador",
    section: "Sistema",
    search: { href: "/admin/users", placeholder: "Pesquisar utilizadores…" },
    help: "Em Utilizadores cria contas e activa ou desactiva o acesso. Em Consultas marca e cancela consultas. O conteúdo dos diários, das conversas e das fichas clínicas não é visível para administradores.",
    nav: [
      { name: "Métricas", href: "/admin/home", icon: ChartColumn },
      { name: "Utilizadores", href: "/admin/users", icon: Users },
      { name: "Consultas", href: "/admin/consults", icon: CalendarDays },
      { name: "Configurações", href: "/admin/settings", icon: SettingsIcon },
    ],
  },
};

const NO_BADGES: Badges = { messages: 0, requests: 0, next: null };

export default function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const config = ROLES[role];

  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [badges, setBadges] = useState<Badges>(NO_BADGES);
  const [news, setNews] = useState<string[]>([]);
  const [toasts, setToasts] = useState<{ id: number; text: string; kind: string }[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [popover, setPopover] = useState<"bell" | "help" | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const nextToast = useRef(0);
  const actionsRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    const id = nextToast.current++;
    setToasts((list) => [...list, { id, text, kind }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 5000);
  }, []);

  const refreshBadges = useCallback(() => {
    apiFetch<Badges>("/auth/badges").then(setBadges, () => {});
  }, []);

  // Só entra quem tem sessão, e cada perfil apenas na sua área
  useEffect(() => {
    let alive = true;
    Promise.all([apiFetch<User>("/auth/me"), apiFetch<Settings>("/settings")]).then(
      ([me, platform]) => {
        if (!alive) return;
        if (me.role !== role) return router.replace(ROLES[me.role].nav[0].href);
        setUser(me);
        setSettings(platform);
        setError("");
      },
      (err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else setError(errorText(err));
      }
    );
    return () => {
      alive = false;
    };
  }, [role, router, attempt]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId || role === "Admin") return;
    refreshBadges();
    const socket = getSocket();

    const onNews = ({ message }: { message: string }) => {
      setNews((list) => [message, ...list].slice(0, 5));
      notify(message);
      refreshBadges();
      refreshAll();
    };
    const onMessage = () => {
      refreshBadges();
      refreshAll();
    };
    // a conta foi desactivada ou a sessão expirou
    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") router.replace("/login");
    };

    const events = ["consultationAssigned", "consultationReminder", "consultationChanged"];
    events.forEach((event) => socket.on(event, onNews));
    socket.on("messageReceived", onMessage);
    socket.on("disconnect", onDisconnect);
    return () => {
      events.forEach((event) => socket.off(event, onNews));
      socket.off("messageReceived", onMessage);
      socket.off("disconnect", onDisconnect);
    };
  }, [userId, role, notify, refreshBadges, router]);

  // Fecha os menus da barra superior ao clicar fora ou com Escape
  useEffect(() => {
    if (!popover) return;
    const onClick = (e: MouseEvent) => {
      if (!actionsRef.current?.contains(e.target as Node)) setPopover(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPopover(null);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [popover]);

  async function logout() {
    try {
      await apiSend("POST", "/auth/logout");
    } catch (err) {
      // sem confirmação do servidor a sessão continuaria aberta neste navegador
      return notify(errorText(err), "error");
    }
    closeSocket();
    router.replace("/login");
  }

  function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    router.push(config.search.href + (q ? `?q=${encodeURIComponent(q)}` : ""));
  }

  if (!user || !settings) return <Loading error={error} onRetry={() => setAttempt((n) => n + 1)} />;

  const current = config.nav.find((item) => pathname.startsWith(item.href));
  const messagesHref = config.nav.find((item) => item.badge === "messages")?.href ?? "";
  const hasNews = badges.messages > 0 || badges.requests > 0 || !!badges.next || news.length > 0;

  return (
    <SessionContext.Provider value={{ user, settings, notify, refreshBadges }}>
      <div className="app active">
        <div className={`backdrop${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)} />

        <aside className={`sidebar${menuOpen ? " open" : ""}`}>
          <div className="sidebar-brand">
            <div className="logo">{settings.platform_name}</div>
            <div className="tag">Acompanhamento Psicológico</div>
          </div>

          <nav className="sidebar-section" aria-label="Navegação principal">
            <div className="sidebar-label">{config.section}</div>
            {config.nav.map((item) => {
              const Icon = item.icon;
              const active = item === current;
              const count = item.badge ? badges[item.badge] : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.name}
                  className={`nav-item${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon />
                  <span>{item.name}</span>
                  {count > 0 && <span className="badge">{count}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <button type="button" className="account" onClick={() => setAccountOpen(true)} title="A minha conta">
              <Avatar name={user.name} photo={user.photo} />
              <div className="user-info">
                <div className="user-name">{user.display_name}</div>
                <div className="user-role">
                  {role === "Psy" && user.gender?.toLowerCase() === "feminino" ? "Psicóloga" : config.label}
                </div>
              </div>
            </button>
            <button type="button" className="logout-btn" onClick={logout} title="Sair" aria-label="Terminar sessão">
              <LogOut size={18} />
            </button>
          </div>
        </aside>

        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Abrir menu">
            <Menu />
          </button>
          <div className="breadcrumb">
            <span className="root">{settings.platform_name} / </span>
            <strong>{current?.name}</strong>
          </div>
          <form className="topbar-search" role="search" onSubmit={search}>
            <Search />
            <input type="text" name="q" placeholder={config.search.placeholder} aria-label={config.search.placeholder} />
          </form>

          <div className="topbar-actions" ref={actionsRef}>
            <div className="popover-wrap">
              <button
                type="button"
                className="icon-btn"
                title="Notificações"
                aria-label="Notificações"
                aria-expanded={popover === "bell"}
                onClick={() => setPopover(popover === "bell" ? null : "bell")}
              >
                <Bell />
                {hasNews && <span className="dot" />}
              </button>
              {popover === "bell" && (
                <div className="popover">
                  <h4>Notificações</h4>
                  {!hasNews && <p className="muted">Sem novidades.</p>}
                  <ul onClick={() => setPopover(null)}>
                    {badges.messages > 0 && (
                      <li>
                        <Link href={messagesHref}>{plural(badges.messages, "mensagem por ler", "mensagens por ler")}</Link>
                      </li>
                    )}
                    {badges.requests > 0 && (
                      <li>
                        <Link href="/psy/home">{plural(badges.requests, "pedido por atribuir", "pedidos por atribuir")}</Link>
                      </li>
                    )}
                    {badges.next && (
                      <li>
                        <Link href={role === "Psy" ? "/psy/agenda" : "/pacients/consults"}>
                          Próxima consulta às {fmtTime(badges.next.dateTime)}
                        </Link>
                      </li>
                    )}
                    {news.map((text, i) => (
                      <li key={i}>
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="popover-wrap">
              <button
                type="button"
                className="icon-btn"
                title="Ajuda"
                aria-label="Ajuda"
                aria-expanded={popover === "help"}
                onClick={() => setPopover(popover === "help" ? null : "help")}
              >
                <CircleHelp />
              </button>
              {popover === "help" && (
                <div className="popover">
                  <h4>Ajuda</h4>
                  <p>{config.help}</p>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main" key={pathname}>
          <div className="view active">{children}</div>
        </main>
      </div>

      {accountOpen && <AccountModal onClose={() => setAccountOpen(false)} onSaved={setUser} />}

      <div className="toasts" role="status">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.kind}`}>
            {toast.text}
          </div>
        ))}
      </div>
    </SessionContext.Provider>
  );
}
