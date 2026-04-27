import { type ReactNode, useMemo } from "react";
import { Text, View, useColorScheme } from "react-native";

import { getColors, fontSize, spacing } from "@/lib/theme";

interface Props {
  label?: string;
  error?: string;
  children: ReactNode;
  helper?: string;
}

export function FormField({ label, error, children, helper }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  return (
    <View style={{ gap: spacing.xs, marginBottom: spacing.md }}>
      {label ? (
        <Text style={{ color: colors.foreground, fontSize: fontSize.sm, fontWeight: "500" }}>
          {label}
        </Text>
      ) : null}
      {children}
      {error ? (
        <Text style={{ color: colors.destructive, fontSize: fontSize.xs }}>{error}</Text>
      ) : helper ? (
        <Text style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>{helper}</Text>
      ) : null}
    </View>
  );
}
