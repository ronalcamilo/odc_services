import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendEachForMulticast = vi.fn();
const ioEmit = vi.fn();
const ioTo = vi.fn(() => ({ emit: ioEmit }));

vi.mock("../../src/lib/firebase.js", () => ({
  getFirebaseMessaging: () => ({ sendEachForMulticast }),
  getFirebaseApp: () => ({}),
}));

vi.mock("../../src/lib/io.js", () => ({
  getIO: () => ({ to: ioTo }),
  setIO: vi.fn(),
}));

const tokenStore = new Map<string, { userId: string; token: string }>();
const userTokens = new Map<string, string[]>();

vi.mock("../../src/modules/notifications/notifications.repository.js", () => ({
  upsertDeviceToken: vi.fn(),
  deleteDeviceTokenForUser: vi.fn(),
  getDeviceTokensByUserId: vi.fn(),
  findDeviceTokenByToken: vi.fn(),
  getTokensByUserIds: vi.fn(async (userIds: string[]) => {
    const out: Array<{ id: string; userId: string; token: string; platform: string; createdAt: Date }> = [];
    for (const uid of userIds) {
      for (const t of userTokens.get(uid) ?? []) {
        out.push({
          id: `id-${t}`,
          userId: uid,
          token: t,
          platform: "ios",
          createdAt: new Date(),
        });
      }
    }
    return out;
  }),
  getUserIdsByRoleName: vi.fn(async (name: string) => (name === "ADMIN" ? ["u1"] : [])),
  deleteTokensByValues: vi.fn(async (tokens: string[]) => {
    for (const t of tokens) tokenStore.delete(t);
    return tokens.length;
  }),
}));

const { notificationsService } = await import(
  "../../src/modules/notifications/notifications.service.js"
);

beforeEach(() => {
  sendEachForMulticast.mockReset();
  ioEmit.mockReset();
  ioTo.mockClear();
  tokenStore.clear();
  userTokens.clear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("notificationsService.sendToUser", () => {
  it("emits to socket and sends FCM multicast for all user tokens", async () => {
    userTokens.set("u1", ["tok-a", "tok-b"]);
    sendEachForMulticast.mockResolvedValue({
      successCount: 2,
      failureCount: 0,
      responses: [{ success: true }, { success: true }],
    });

    const result = await notificationsService.sendToUser("u1", {
      title: "hi",
      body: "there",
      data: { kind: "test" },
    });

    expect(ioTo).toHaveBeenCalledWith("user:u1");
    expect(ioEmit).toHaveBeenCalledWith(
      "notification:new",
      expect.objectContaining({ title: "hi", body: "there", data: { kind: "test" } }),
    );
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        tokens: ["tok-a", "tok-b"],
        notification: { title: "hi", body: "there" },
        data: { kind: "test" },
      }),
    );
    expect(result).toEqual({
      socketDelivered: true,
      pushSent: 2,
      pushFailed: 0,
      invalidTokensRemoved: 0,
    });
  });

  it("removes only invalid tokens from FCM responses", async () => {
    userTokens.set("u1", ["good", "stale", "bad"]);
    sendEachForMulticast.mockResolvedValue({
      successCount: 1,
      failureCount: 2,
      responses: [
        { success: true },
        {
          success: false,
          error: { code: "messaging/registration-token-not-registered", message: "x" },
        },
        { success: false, error: { code: "messaging/server-unavailable", message: "x" } },
      ],
    });

    const repo = await import(
      "../../src/modules/notifications/notifications.repository.js"
    );

    const result = await notificationsService.sendToUser("u1", {
      title: "t",
      body: "b",
    });

    expect(repo.deleteTokensByValues).toHaveBeenCalledWith(["stale"]);
    expect(result.invalidTokensRemoved).toBe(1);
    expect(result.pushSent).toBe(1);
    expect(result.pushFailed).toBe(2);
  });

  it("falls back to no-op push when FCM is disabled", async () => {
    userTokens.set("u1", ["tok"]);
    const firebase = await import("../../src/lib/firebase.js");
    vi.spyOn(firebase, "getFirebaseMessaging").mockReturnValueOnce(null);

    const result = await notificationsService.sendToUser("u1", { title: "t", body: "b" });

    expect(sendEachForMulticast).not.toHaveBeenCalled();
    expect(result.pushSent).toBe(0);
    expect(result.pushFailed).toBe(0);
    expect(result.socketDelivered).toBe(true);
  });

  it("handles users with no device tokens without calling FCM", async () => {
    sendEachForMulticast.mockResolvedValue({
      successCount: 0,
      failureCount: 0,
      responses: [],
    });

    const result = await notificationsService.sendToUser("ghost", {
      title: "t",
      body: "b",
    });

    expect(sendEachForMulticast).not.toHaveBeenCalled();
    expect(result).toEqual({
      socketDelivered: true,
      pushSent: 0,
      pushFailed: 0,
      invalidTokensRemoved: 0,
    });
  });
});

describe("notificationsService.sendToRole", () => {
  it("fans out to every user holding the role", async () => {
    userTokens.set("u1", ["t1"]);
    sendEachForMulticast.mockResolvedValue({
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true }],
    });

    const result = await notificationsService.sendToRole("ADMIN", {
      title: "t",
      body: "b",
    });

    expect(ioTo).toHaveBeenCalledWith("user:u1");
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({ tokens: ["t1"] }),
    );
    expect(result.pushSent).toBe(1);
  });

  it("returns zero counts when no users hold the role", async () => {
    const result = await notificationsService.sendToRole("UNKNOWN", {
      title: "t",
      body: "b",
    });
    expect(sendEachForMulticast).not.toHaveBeenCalled();
    expect(result).toEqual({
      socketDelivered: false,
      pushSent: 0,
      pushFailed: 0,
      invalidTokensRemoved: 0,
    });
  });
});
