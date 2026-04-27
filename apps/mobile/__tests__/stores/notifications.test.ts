import { beforeEach, describe, expect, it } from "vitest";

import { useNotificationsStore } from "@/stores/notifications";

beforeEach(() => {
  useNotificationsStore.setState({ items: [], unreadCount: 0 }, false);
});

describe("useNotificationsStore", () => {
  it("add increments unreadCount and prepends", () => {
    useNotificationsStore.getState().add({ title: "first" });
    useNotificationsStore.getState().add({ title: "second" });
    const s = useNotificationsStore.getState();
    expect(s.items.length).toBe(2);
    expect(s.items[0]?.title).toBe("second");
    expect(s.items[1]?.title).toBe("first");
    expect(s.unreadCount).toBe(2);
  });

  it("caps items at 100", () => {
    const { add } = useNotificationsStore.getState();
    for (let i = 0; i < 101; i += 1) {
      add({ title: `n-${i}` });
    }
    const s = useNotificationsStore.getState();
    expect(s.items.length).toBe(100);
    expect(s.items[0]?.title).toBe("n-100");
  });

  it("markRead marks single item read and updates unreadCount", () => {
    useNotificationsStore.getState().add({ title: "a" });
    useNotificationsStore.getState().add({ title: "b" });
    const id = useNotificationsStore.getState().items[0]!.id;
    useNotificationsStore.getState().markRead(id);
    const s = useNotificationsStore.getState();
    expect(s.items.find((i) => i.id === id)?.read).toBe(true);
    expect(s.unreadCount).toBe(1);
  });

  it("markAllRead marks every item and unreadCount = 0", () => {
    useNotificationsStore.getState().add({ title: "a" });
    useNotificationsStore.getState().add({ title: "b" });
    useNotificationsStore.getState().markAllRead();
    const s = useNotificationsStore.getState();
    expect(s.items.every((i) => i.read)).toBe(true);
    expect(s.unreadCount).toBe(0);
  });

  it("clear empties items and unreadCount", () => {
    useNotificationsStore.getState().add({ title: "a" });
    useNotificationsStore.getState().clear();
    const s = useNotificationsStore.getState();
    expect(s.items.length).toBe(0);
    expect(s.unreadCount).toBe(0);
  });

  it("preserves data payload from FCM", () => {
    useNotificationsStore.getState().add({
      title: "with data",
      body: "body",
      data: { foo: "bar" },
    });
    const s = useNotificationsStore.getState();
    expect(s.items[0]?.data).toEqual({ foo: "bar" });
    expect(s.items[0]?.body).toBe("body");
  });
});
