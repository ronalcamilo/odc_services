import { useMemo } from "react";
import { ActivityIndicator, Pressable, Text, useColorScheme } from "react-native";

import { getColors, fontSize, radius, spacing } from "@/lib/theme";

type Variant = "primary" | "secondary" | "destructive" | "ghost";
type Size = "default" | "sm";

interface Props {
  children: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
}

export function Button({
  children,
  onPress,
  variant = "primary",
  size = "default",
  disabled = false,
  loading = false,
  accessibilityLabel,
}: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);

  const palettes: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: colors.primaryForeground },
    secondary: { bg: colors.muted, fg: colors.foreground },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground },
    ghost: { bg: "transparent", fg: colors.foreground, border: colors.border },
  };
  const p = palettes[variant];
  const padV = size === "sm" ? spacing.sm : spacing.md;
  const padH = size === "sm" ? spacing.md : spacing.lg;
  const fz = size === "sm" ? fontSize.sm : fontSize.base;
  const opacity = disabled || loading ? 0.6 : 1;

  return (
    <Pressable
      onPress={loading || disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          backgroundColor: p.bg,
          borderRadius: radius.md,
          borderWidth: variant === "ghost" ? 1 : 0,
          borderColor: p.border,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: pressed ? opacity * 0.85 : opacity,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: spacing.sm,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <Text style={{ color: p.fg, fontSize: fz, fontWeight: "600" }}>{children}</Text>
      )}
    </Pressable>
  );
}
