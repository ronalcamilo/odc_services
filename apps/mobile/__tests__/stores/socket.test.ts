import type { Socket } from "socket.io-client";
import { beforeEach, describe, expect, it } from "vitest";

import { useSocketStore } from "@/stores/socket";

beforeEach(() => {
  useSocketStore.setState({ socket: null, isConnected: false }, false);
});

describe("useSocketStore", () => {
  it("default state has null socket and disconnected", () => {
    const s = useSocketStore.getState();
    expect(s.socket).toBeNull();
    expect(s.isConnected).toBe(false);
  });

  it("setSocket writes value", () => {
    const fakeSocket = {} as Socket;
    useSocketStore.getState().setSocket(fakeSocket);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
    useSocketStore.getState().setSocket(null);
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("setConnected toggles flag", () => {
    useSocketStore.getState().setConnected(true);
    expect(useSocketStore.getState().isConnected).toBe(true);
    useSocketStore.getState().setConnected(false);
    expect(useSocketStore.getState().isConnected).toBe(false);
  });
});
