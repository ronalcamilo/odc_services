import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { secureStorage } from "@/lib/secureStorage";

export type ThemeMode = "system" | "light" | "dark";

interface UIState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: "system",
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "ingenio.ui",
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
