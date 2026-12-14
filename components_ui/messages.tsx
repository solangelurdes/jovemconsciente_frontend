"use client";

import { ArrowLeft, Send } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/components_shell/session";
import { apiFetch, errorText } from "@/lib/api";
import { dayKey, fmtShort, fmtTime, isUpcoming } from "@/lib/format";
import { getSocket } from "@/lib/socket";
import type { Consult, Message, MyConsult, Role } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Avatar, Loading } from "./basics";

const partner = (c: Consult, role: Role) => (role === "Psy" ? c.pacient : c.psy!);

// Ecrã de mensagens do paciente e do psicólogo: uma conversa por consulta
export default function Messages({ subtitle }: { subtitle: string }) {
  const { user } = useSession();
  const router = useRouter();
  const pathname = user.role === "Psy" ? "/psy/messages" : "/pacients/messages";
  const requested = Number(useSearchParams().get("consulta"));
  const { data, error, reload } = useApi<MyConsult[]>("/consult/list_my_consults");

  if (!data) return <Loading error={error} onRetry={reload} />;

  // conversas com mensagens mais recentes primeiro, depois as próximas consultas
  const chats = data
    .filter((c) => c.psy && (c.status !== "Cancelado" || c.last_message))
    .sort(
      (a, b) =>
        (b.last_message_at ?? "").localeCompare(a.last_message_at ?? "") ||
        Number(isUpcoming(b)) - Number(isUpcoming(a)) ||
        a.dateTime.localeCompare(b.dateTime)
    );
  const selected = chats.find((c) => c.id === requested) ?? chats[0];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Mensagens</h1>
          <p>{subtitle}</p>
        </div>
      </div>

      {!selected ? (
        <div className="card empty">As conversas aparecem aqui assim que tiver uma consulta marcada.</div>
      ) : (
        <div
          className={`chat-container${requested || chats.length === 1 ? "" : " pick"}`}
          style={chats.length === 1 ? { gridTemplateColumns: "1fr" } : undefined}
        >
          {chats.length > 1 && (
            <div className="chat-sidebar">
              {chats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chat-contact${c.id === selected.id ? " active" : ""}`}
                  onClick={() => router.replace(`${pathname}?consulta=${c.id}`)}
                >
                  <div className="name">
                    {partner(c, user.role).name}
                    {c.unread_count > 0 && c.id !== selected.id && <span className="count">{c.unread_count}</span>}
                  </div>
                  <div className="last-msg">{c.last_message ?? "Ainda sem mensagens"}</div>
                  <div className="last-msg">
                    Consulta de {fmtShort(c.dateTime)}, {fmtTime(c.dateTime)}
                  </div>
                </button>
              ))}
            </div>
          )}
          <Chat key={selected.id} consultId={selected.id} onBack={chats.length > 1 ? () => router.replace(pathname) : undefined} />
        </div>
      )}
    </>
  );
}

function Chat({ consultId, onBack }: { consultId: number; onBack?: () => void }) {
  const { user, notify, refreshBadges } = useSession();
  const [consult, setConsult] = useState<Consult | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [online, setOnline] = useState(false);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const socket = getSocket();

    const load = () =>
      apiFetch<Consult & { messages: Message[] }>(`/message/get_data_chat/${consultId}`).then(
        ({ messages: history, ...data }) => {
          if (!alive) return;
          setConsult(data);
          // junta as que chegaram pelo socket enquanto o pedido estava a decorrer
          setMessages((now) => [...history, ...now.filter((m) => !history.some((h) => h.id === m.id))]);
          refreshBadges();
        },
        (err) => alive && setError(errorText(err))
      );
    // também corre ao recuperar a ligação, para não perder mensagens
    const join = () => {
      socket.emit("joinConsultation", { consultationId: consultId });
      load();
    };
    const onMessage = (message: Message) => {
      if (message.consultation_id !== consultId) return;
      setMessages((now) => (now.some((m) => m.id === message.id) ? now : [...now, message]));
      if (message.sender_role !== user.role) {
        setTyping(false);
        socket.emit("markRead", { consultationId: consultId });
        setTimeout(refreshBadges, 500);
      }
    };
    const onPresence = ({ onlineCount }: { onlineCount: number }) => setOnline(onlineCount > 1);
    const onTyping = ({ isTyping }: { isTyping: boolean }) => setTyping(isTyping);
    const onError = ({ message }: { message: string }) => notify(message, "error");
    const onDisconnect = () => setOnline(false);

    socket.on("connect", join);
    socket.on("newMessage", onMessage);
    socket.on("presence", onPresence);
    socket.on("typing", onTyping);
    socket.on("errorMessage", onError);
    socket.on("disconnect", onDisconnect);
    if (socket.connected) join();
    else load();

    return () => {
      alive = false;
      clearTimeout(typingTimer.current);
      socket.off("connect", join);
      socket.off("newMessage", onMessage);
      socket.off("presence", onPresence);
      socket.off("typing", onTyping);
      socket.off("errorMessage", onError);
      socket.off("disconnect", onDisconnect);
      socket.emit("leaveConsultation", { consultationId: consultId });
    };
  }, [consultId, user.role, notify, refreshBadges]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages]);

  function type(value: string) {
    setText(value);
    const socket = getSocket();
    socket.emit("typing", { consultationId: consultId, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit("typing", { consultationId: consultId, isTyping: false }), 1500);
  }

  function send() {
    const content = text.trim();
    if (!content) return;
    const socket = getSocket();
    if (!socket.connected) return notify("Sem ligação ao chat. Tente novamente dentro de momentos.", "error");
    socket.emit("sendMessage", { consultationId: consultId, content });
    setText("");
  }

  if (!consult) {
    return (
      <div className="chat-main">
        <Loading error={error} />
      </div>
    );
  }

  const other = partner(consult, user.role);
  return (
    <div className="chat-main">
      <div className="chat-header">
        {onBack && (
          <button type="button" className="icon-btn chat-back" onClick={onBack} aria-label="Ver conversas">
            <ArrowLeft />
          </button>
        )}
        <Avatar name={other.name} photo={other.photo} alt={user.role === "Pacient"} />
        <div className="grow">
          <div style={{ fontWeight: 600, fontSize: 15, color: "var(--primary)" }}>{other.name}</div>
          <div className={`presence${online ? " on" : ""}`}>
            <span className="status-dot" /> {typing ? "A escrever…" : online ? "Online" : "Offline"}
          </div>
        </div>
      </div>

      <div className="chat-messages" ref={list}>
        {messages.length === 0 && <p className="empty">Ainda não há mensagens nesta conversa.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`message ${m.sender_role === user.role ? "sent" : "received"}`}>
            {m.content}
            <div className="time">
              {dayKey(m.timestamp) === dayKey() ? "" : `${fmtShort(m.timestamp)}, `}
              {fmtTime(m.timestamp)}
            </div>
          </div>
        ))}
      </div>

      {consult.status === "Pendente" ? (
        <form
          className="chat-input-area"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            value={text}
            maxLength={5000}
            placeholder="Escreva a sua mensagem..."
            aria-label="Mensagem"
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button className="btn-send" aria-label="Enviar">
            <Send size={20} />
          </button>
        </form>
      ) : (
        <div className="chat-closed">Esta consulta já foi encerrada. A conversa está em modo de leitura.</div>
      )}
    </div>
  );
}
