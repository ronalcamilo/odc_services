import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore, type AuthUser } from "@/stores/auth";

const sampleUser: AuthUser = {
  id: "u1",
  email: "user@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  status: "ACTIVE",
  mustChangePassword: false,
  roles: ["admin"],
  permissions: ["users.read"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("useAuthStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }, false);
  });

  it("setSession stores tokens and user", () => {
    useAuthStore.getState().setSession({
      accessToken: "at1",
      refreshToken: "rt1",
      user: sampleUser,
    });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("at1");
    expect(s.refreshToken).toBe("rt1");
    expect(s.user?.id).toBe("u1");
  });

  it("setSession with no user defaults to null", () => {
    useAuthStore.getState().setSession({
      accessToken: "at",
      refreshToken: "rt",
    });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("setTokens updates only tokens, leaving user untouched", () => {
    useAuthStore.getState().setSession({
      accessToken: "at1",
      refreshToken: "rt1",
      user: sampleUser,
    });
    useAuthStore.getState().setTokens({ accessToken: "at2", refreshToken: "rt2" });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("at2");
    expect(s.refreshToken).toBe("rt2");
    expect(s.user?.id).toBe("u1");
  });

  it("setUser replaces user", () => {
    useAuthStore.getState().setUser(sampleUser);
    expect(useAuthStore.getState().user?.email).toBe("user@example.com");
    useAuthStore.getState().setUser(null);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("setMustChangePassword toggles flag on user", () => {
    useAuthStore.getState().setUser(sampleUser);
    useAuthStore.getState().setMustChangePassword(true);
    expect(useAuthStore.getState().user?.mustChangePassword).toBe(true);
    useAuthStore.getState().setMustChangePassword(false);
    expect(useAuthStore.getState().user?.mustChangePassword).toBe(false);
  });

  it("setMustChangePassword no-ops when user is null", () => {
    useAuthStore.getState().setMustChangePassword(true);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("clear wipes tokens and user", () => {
    useAuthStore.getState().setSession({
      accessToken: "at1",
      refreshToken: "rt1",
      user: sampleUser,
    });
    useAuthStore.getState().clear();
    const s = useAuthStore.getState();
    expect(s.accessToken).toBeNull();
    expect(s.refreshToken).toBeNull();
    expect(s.user).toBeNull();
  });

  it("only persists accessToken and refreshToken in localStorage", async () => {
    useAuthStore.getState().setSession({
      accessToken: "at1",
      refreshToken: "rt1",
      user: sampleUser,
    });
    // Persist middleware writes synchronously after set in zustand v4.
    const raw = localStorage.getItem("ingenio.auth");
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string);
    expect(parsed.state).toEqual({ accessToken: "at1", refreshToken: "rt1" });
    expect(parsed.state.user).toBeUndefined();
  });
});
