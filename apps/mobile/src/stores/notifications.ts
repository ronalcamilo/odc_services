import { create } from "zustand";

export interface Notification {
  id: string;
  title: string;
  body?: string;
  receivedAt: number;
  read: boolean;
  data?: Record<string, unknown>;
}

interface NotificationsState {
  items: Notification[];
  unreadCount: number;
  add: (n: Omit<Notification, "id" | "receivedAt" | "read">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clear: () => void;
}

function makeId(): string {
  // RN doesn't ship crypto.randomUUID by default. Cheap fallback.
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useNotificationsStore = create<NotificationsState>((set) => ({
  items: [],
  unreadCount: 0,
  add: (n) =>
    set((s) => {
      const next: Notification = {
        ...n,
        id: makeId(),
        receivedAt: Date.now(),
        read: false,
      };
      const items = [next, ...s.items].slice(0, 100);
      return { items, unreadCount: items.filter((i) => !i.read).length };
    }),
  markRead: (id) =>
    set((s) => {
      const items = s.items.map((i) => (i.id === id ? { ...i, read: true } : i));
      return { items, unreadCount: items.filter((i) => !i.read).length };
    }),
  markAllRead: () =>
    set((s) => ({
      items: s.items.map((i) => ({ ...i, read: true })),
      unreadCount: 0,
    })),
  clear: () => set({ items: [], unreadCount: 0 }),
}));
