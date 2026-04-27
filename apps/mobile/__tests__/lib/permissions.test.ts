import { beforeEach, describe, expect, it } from "vitest";

import { hasPermission } from "@/lib/permissions";
import type { AuthUser } from "@/stores/auth";
import { useAuthStore } from "@/stores/auth";

const userWithPerms: AuthUser = {
  id: "u1",
  email: "u@example.com",
  firstName: null,
  lastName: null,
  status: "ACTIVE",
  mustChangePassword: false,
  roles: [],
  permissions: ["users.read", "users.write"],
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

describe("hasPermission", () => {
  it("returns false when user is null", () => {
    expect(hasPermission("users.read")).toBe(false);
  });

  it("returns true when permission present on user", () => {
    useAuthStore.setState({ user: userWithPerms });
    expect(hasPermission("users.read")).toBe(true);
    expect(hasPermission("users.write")).toBe(true);
  });

  it("returns false when permission absent", () => {
    useAuthStore.setState({ user: userWithPerms });
    expect(hasPermission("users.delete")).toBe(false);
  });

  it("returns false when user has empty permissions array", () => {
    useAuthStore.setState({ user: { ...userWithPerms, permissions: [] } });
    expect(hasPermission("users.read")).toBe(false);
  });
});
