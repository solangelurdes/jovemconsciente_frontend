import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  socket ??= io(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000", { withCredentials: true });
  return socket;
}

// Ao terminar sessão: a ligação fica associada ao utilizador que a abriu
export function closeSocket() {
  socket?.disconnect();
  socket = null;
}
