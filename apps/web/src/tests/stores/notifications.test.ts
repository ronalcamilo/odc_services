import { beforeEach, describe, expect, it } from "vitest";

import { useNotificationsStore } from "@/stores/notifications";

describe("useNotificationsStore", () => {
  beforeEach(() => {
    useNotificationsStore.setState({ items: [], unreadCount: 0 }, false);
  });

  it("add increments unreadCount and prepends item", () => {
    useNotificationsStore.getState().add({ title: "First" });
    useNotificationsStore.getState().add({ title: "Second" });
    const s = useNotificationsStore.getState();
    expect(s.items.length).toBe(2);
    expect(s.items[0]?.title).toBe("Second");
    expect(s.items[1]?.title).toBe("First");
    expect(s.unreadCount).toBe(2);
    expect(s.items[0]?.read).toBe(false);
    expect(typeof s.items[0]?.id).toBe("string");
    expect(typeof s.items[0]?.receivedAt).toBe("number");
  });

  it("markRead decrements unreadCount", () => {
    useNotificationsStore.getState().add({ title: "A" });
    useNotificationsStore.getState().add({ title: "B" });
    const firstId = useNotificationsStore.getState().items[0]!.id;
    useNotificationsStore.getState().markRead(firstId);
    const s = useNotificationsStore.getState();
    expect(s.unreadCount).toBe(1);
    expect(s.items.find((i) => i.id === firstId)?.read).toBe(true);
  });

  it("markAllRead zeroes unreadCount", () => {
    useNotificationsStore.getState().add({ title: "A" });
    useNotificationsStore.getState().add({ title: "B" });
    useNotificationsStore.getState().add({ title: "C" });
    useNotificationsStore.getState().markAllRead();
    const s = useNotificationsStore.getState();
    expect(s.unreadCount).toBe(0);
    expect(s.items.every((i) => i.read)).toBe(true);
  });

  it("items are capped at 100", () => {
    for (let i = 0; i < 120; i++) {
      useNotificationsStore.getState().add({ title: `n${i}` });
    }
    const s = useNotificationsStore.getState();
    expect(s.items.length).toBe(100);
    // newest first
    expect(s.items[0]?.title).toBe("n119");
    expect(s.unreadCount).toBe(100);
  });

  it("clear empties the list", () => {
    useNotificationsStore.getState().add({ title: "A" });
    useNotificationsStore.getState().clear();
    const s = useNotificationsStore.getState();
    expect(s.items).toEqual([]);
    expect(s.unreadCount).toBe(0);
  });
});
