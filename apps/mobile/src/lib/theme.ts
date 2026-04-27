export const lightColors = {
  background: "#ffffff",
  foreground: "#0f172a",
  card: "#ffffff",
  cardBorder: "#e2e8f0",
  muted: "#f1f5f9",
  mutedForeground: "#64748b",
  primary: "#0f172a",
  primaryForeground: "#f8fafc",
  destructive: "#ef4444",
  destructiveForeground: "#fefefe",
  border: "#e2e8f0",
  input: "#e2e8f0",
  ring: "#0f172a",
};

export const darkColors = {
  background: "#0f172a",
  foreground: "#f8fafc",
  card: "#0f172a",
  cardBorder: "#1e293b",
  muted: "#1e293b",
  mutedForeground: "#94a3b8",
  primary: "#f8fafc",
  primaryForeground: "#0f172a",
  destructive: "#7f1d1d",
  destructiveForeground: "#fef2f2",
  border: "#1e293b",
  input: "#1e293b",
  ring: "#cbd5e1",
};

export const radius = { sm: 4, md: 6, lg: 8, xl: 12 };
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
};
export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 28,
};

export type ColorScheme = "light" | "dark";
export type ThemeColors = typeof lightColors;

export function getColors(scheme: ColorScheme): ThemeColors {
  return scheme === "dark" ? darkColors : lightColors;
}
