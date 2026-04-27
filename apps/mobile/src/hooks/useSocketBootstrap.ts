import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { useMeQuery, useUsersQuery } from "@/graphql/__generated__";
import { createSocket } from "@/lib/socket";
import { useAuthStore } from "@/stores/auth";
import { useNotificationsStore } from "@/stores/notifications";
import { useSocketStore } from "@/stores/socket";

export function useSocketBootstrap() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const setSocket = useSocketStore((s) => s.setSocket);
  const setConnected = useSocketStore((s) => s.setConnected);
  const addNotification = useNotificationsStore((s) => s.add);

  useEffect(() => {
    if (!accessToken || !user) return;

    const socket = createSocket(accessToken);
    setSocket(socket);

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    socket.on(
      "notification:new",
      (payload: { title: string; body?: string; data?: Record<string, unknown> }) => {
        addNotification({
          title: payload.title,
          body: payload.body,
          data: payload.data,
        });
      },
    );

    socket.on("user:role-changed", () => {
      void queryClient.invalidateQueries({ queryKey: useUsersQuery.getKey() });
      void queryClient.invalidateQueries({ queryKey: useMeQuery.getKey() });
    });

    const onAppState = (status: string) => {
      if (status === "active" && !socket.connected) {
        socket.connect();
      }
    };
    const sub = AppState.addEventListener("change", onAppState);

    return () => {
      sub.remove();
      setConnected(false);
      setSocket(null);
      socket.disconnect();
    };
  }, [accessToken, user, queryClient, setSocket, setConnected, addNotification]);
}
