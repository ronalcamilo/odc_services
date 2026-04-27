import { type ReactNode, useMemo } from "react";
import { Text, View, useColorScheme } from "react-native";

import { getColors, fontSize, spacing } from "@/lib/theme";

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xl,
        gap: spacing.sm,
      }}
    >
      <Text style={{ color: colors.foreground, fontSize: fontSize.lg, fontWeight: "600" }}>
        {title}
      </Text>
      {description ? (
        <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm, textAlign: "center" }}>
          {description}
        </Text>
      ) : null}
      {action}
    </View>
  );
}
