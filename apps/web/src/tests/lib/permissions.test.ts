import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { hasPermission, useHasPermission } from "@/lib/permissions";
import { useAuthStore, type AuthUser } from "@/stores/auth";

const baseUser: AuthUser = {
  id: "u1",
  email: "perm@example.com",
  firstName: null,
  lastName: null,
  status: "ACTIVE",
  mustChangePassword: false,
  roles: ["admin"],
  permissions: ["users.read", "users.write"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("permissions", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }, false);
  });

  describe("hasPermission", () => {
    it("returns false when no user is set", () => {
      expect(hasPermission("users.read")).toBe(false);
    });

    it("returns true when user has the permission", () => {
      useAuthStore.setState({ user: baseUser });
      expect(hasPermission("users.read")).toBe(true);
      expect(hasPermission("users.write")).toBe(true);
    });

    it("returns false when user lacks the permission", () => {
      useAuthStore.setState({ user: baseUser });
      expect(hasPermission("users.delete")).toBe(false);
    });

    it("returns false when user has empty permissions array", () => {
      useAuthStore.setState({ user: { ...baseUser, permissions: [] } });
      expect(hasPermission("users.read")).toBe(false);
    });
  });

  describe("useHasPermission", () => {
    it("returns false when no user is set", () => {
      const { result } = renderHook(() => useHasPermission("users.read"));
      expect(result.current).toBe(false);
    });

    it("returns true when user has the permission", () => {
      useAuthStore.setState({ user: baseUser });
      const { result } = renderHook(() => useHasPermission("users.read"));
      expect(result.current).toBe(true);
    });

    it("returns false when user lacks the permission", () => {
      useAuthStore.setState({ user: baseUser });
      const { result } = renderHook(() => useHasPermission("users.delete"));
      expect(result.current).toBe(false);
    });
  });
});
