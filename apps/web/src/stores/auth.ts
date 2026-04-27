import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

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
  user: AuthUser | null;
  setSession: (s: { accessToken: string; refreshToken: string; user?: AuthUser | null }) => void;
  setTokens: (s: { accessToken: string; refreshToken: string }) => void;
  setUser: (u: AuthUser | null) => void;
  setMustChangePassword: (flag: boolean) => void;
  clear: () => void;
}

type PersistedShape = Pick<AuthState, "accessToken" | "refreshToken">;

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: ({ accessToken, refreshToken, user }) =>
        set({ accessToken, refreshToken, user: user ?? null }),
      setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),
      setMustChangePassword: (flag) =>
        set((s) => (s.user ? { user: { ...s.user, mustChangePassword: flag } } : {})),
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: "ingenio.auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (s): PersistedShape => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
      }),
    },
  ),
);

// Convenience selector for components.
export const selectIsAuthenticated = (s: AuthState) => Boolean(s.accessToken);
