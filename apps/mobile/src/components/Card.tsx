import { type ReactNode, useMemo } from "react";
import { Text, View, useColorScheme } from "react-native";

import { getColors, fontSize, radius, spacing } from "@/lib/theme";

interface Props {
  children: ReactNode;
  title?: string;
  description?: string;
  padded?: boolean;
}

export function Card({ children, title, description, padded = true }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        padding: padded ? spacing.lg : 0,
        gap: spacing.sm,
      }}
    >
      {title ? (
        <Text style={{ color: colors.foreground, fontSize: fontSize.lg, fontWeight: "600" }}>
          {title}
        </Text>
      ) : null}
      {description ? (
        <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm }}>{description}</Text>
      ) : null}
      {children}
    </View>
  );
}
