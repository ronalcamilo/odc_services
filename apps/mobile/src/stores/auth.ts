import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { secureStorage } from "@/lib/secureStorage";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  mustChangePassword: boolean;
  roles: string[];
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  fcmToken: string | null;
  user: AuthUser | null;
  hasHydrated: boolean;
  setTokens: (s: { accessToken: string; refreshToken: string }) => void;
  setSession: (s: { accessToken: string; refreshToken: string; user?: AuthUser | null }) => void;
  setUser: (u: AuthUser | null) => void;
  setMustChangePassword: (flag: boolean) => void;
  setFcmToken: (token: string | null) => void;
  setHasHydrated: (flag: boolean) => void;
  clear: () => void;
}

type PersistedShape = Pick<AuthState, "accessToken" | "refreshToken" | "fcmToken">;

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      fcmToken: null,
      user: null,
      hasHydrated: false,
      setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
      setSession: ({ accessToken, refreshToken, user }) =>
        set({ accessToken, refreshToken, user: user ?? null }),
      setUser: (user) => set({ user }),
      setMustChangePassword: (flag) =>
        set((s) => (s.user ? { user: { ...s.user, mustChangePassword: flag } } : {})),
      setFcmToken: (fcmToken) => set({ fcmToken }),
      setHasHydrated: (flag) => set({ hasHydrated: flag }),
      clear: () =>
        set({
          accessToken: null,
          refreshToken: null,
          fcmToken: null,
          user: null,
        }),
    }),
    {
      name: "ingenio.auth",
      storage: createJSONStorage(() => secureStorage),
      partialize: (s): PersistedShape => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        fcmToken: s.fcmToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

export const selectIsAuthenticated = (s: AuthState) => Boolean(s.accessToken);
