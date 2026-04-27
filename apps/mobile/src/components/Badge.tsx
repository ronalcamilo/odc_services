import { useMemo } from "react";
import { Text, View, useColorScheme } from "react-native";

import { getColors, fontSize, radius, spacing } from "@/lib/theme";

type Variant = "default" | "secondary" | "destructive" | "success";

interface Props {
  children: string;
  variant?: Variant;
}

export function Badge({ children, variant = "default" }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  const palettes: Record<Variant, { bg: string; fg: string }> = {
    default: { bg: colors.primary, fg: colors.primaryForeground },
    secondary: { bg: colors.muted, fg: colors.foreground },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground },
    success: { bg: "#10b981", fg: "#ffffff" },
  };
  const p = palettes[variant];
  return (
    <View
      style={{
        backgroundColor: p.bg,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.sm,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color: p.fg, fontSize: fontSize.xs, fontWeight: "500" }}>{children}</Text>
    </View>
  );
}
