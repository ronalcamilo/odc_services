import { io, type Socket } from "socket.io-client";

const url = process.env.EXPO_PUBLIC_WS_URL ?? "ws://localhost:4000";

export function createSocket(token: string): Socket {
  return io(url, {
    auth: { token },
    transports: ["websocket"],
    autoConnect: true,
  });
}
