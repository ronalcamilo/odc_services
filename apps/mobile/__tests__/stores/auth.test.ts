import { beforeEach, describe, expect, it } from "vitest";

import type { AuthUser } from "@/stores/auth";
import { useAuthStore, selectIsAuthenticated } from "@/stores/auth";

const sampleUser: AuthUser = {
  id: "u1",
  email: "u@example.com",
  firstName: "U",
  lastName: "One",
  status: "ACTIVE",
  mustChangePassword: false,
  roles: ["admin"],
  permissions: ["users.read"],
  createdAt: "2024-01-01",
  updatedAt: "2024-01-02",
};

beforeEach(() => {
  useAuthStore.setState(
    {
      accessToken: null,
      refreshToken: null,
      fcmToken: null,
      user: null,
      hasHydrated: false,
    },
    false,
  );
});

describe("useAuthStore", () => {
  it("setTokens stores access + refresh", () => {
    useAuthStore.getState().setTokens({
      accessToken: "AT",
      refreshToken: "RT",
    });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("AT");
    expect(s.refreshToken).toBe("RT");
    expect(s.user).toBeNull();
  });

  it("setSession stores tokens and user", () => {
    useAuthStore.getState().setSession({
      accessToken: "AT2",
      refreshToken: "RT2",
      user: sampleUser,
    });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("AT2");
    expect(s.refreshToken).toBe("RT2");
    expect(s.user).toEqual(sampleUser);
  });

  it("setSession with no user clears user to null", () => {
    useAuthStore.setState({ user: sampleUser });
    useAuthStore.getState().setSession({
      accessToken: "AT3",
      refreshToken: "RT3",
    });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("setMustChangePassword flips flag on existing user", () => {
    useAuthStore.setState({ user: { ...sampleUser, mustChangePassword: false } });
    useAuthStore.getState().setMustChangePassword(true);
    expect(useAuthStore.getState().user?.mustChangePassword).toBe(true);
  });

  it("setMustChangePassword is no-op when no user", () => {
    useAuthStore.getState().setMustChangePassword(true);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("setUser writes user", () => {
    useAuthStore.getState().setUser(sampleUser);
    expect(useAuthStore.getState().user).toEqual(sampleUser);
    useAuthStore.getState().setUser(null);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("setFcmToken stores it", () => {
    useAuthStore.getState().setFcmToken("FCM-XYZ");
    expect(useAuthStore.getState().fcmToken).toBe("FCM-XYZ");
  });

  it("clear zeros tokens, fcm and user", () => {
    useAuthStore.setState({
      accessToken: "AT",
      refreshToken: "RT",
      fcmToken: "FCM",
      user: sampleUser,
    });
    useAuthStore.getState().clear();
    const s = useAuthStore.getState();
    expect(s.accessToken).toBeNull();
    expect(s.refreshToken).toBeNull();
    expect(s.fcmToken).toBeNull();
    expect(s.user).toBeNull();
  });

  it("partialize persists only tokens + fcmToken (no user)", () => {
    const partialize = useAuthStore.persist.getOptions().partialize;
    expect(partialize).toBeDefined();
    const out = partialize!({
      accessToken: "AT",
      refreshToken: "RT",
      fcmToken: "FCM",
      user: sampleUser,
      hasHydrated: true,
      setTokens: () => undefined,
      setSession: () => undefined,
      setUser: () => undefined,
      setMustChangePassword: () => undefined,
      setFcmToken: () => undefined,
      setHasHydrated: () => undefined,
      clear: () => undefined,
    }) as Record<string, unknown>;
    expect(out.accessToken).toBe("AT");
    expect(out.refreshToken).toBe("RT");
    expect(out.fcmToken).toBe("FCM");
    expect(out.user).toBeUndefined();
    expect(out.hasHydrated).toBeUndefined();
  });

  it("selectIsAuthenticated true when accessToken present", () => {
    expect(selectIsAuthenticated(useAuthStore.getState())).toBe(false);
    useAuthStore.setState({ accessToken: "AT" });
    expect(selectIsAuthenticated(useAuthStore.getState())).toBe(true);
  });
});
