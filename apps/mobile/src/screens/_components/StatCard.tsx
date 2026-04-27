import { useMemo } from "react";
import { Text, View, useColorScheme } from "react-native";

import { Card } from "@/components";
import { fontSize, getColors, spacing } from "@/lib/theme";

interface Props {
  label: string;
  value: string;
  loading?: boolean;
}

export function StatCard({ label, value, loading = false }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  return (
    <View style={{ flex: 1 }}>
      <Card>
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: fontSize.sm,
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            color: colors.foreground,
            fontSize: fontSize["2xl"],
            fontWeight: "700",
            marginTop: spacing.xs,
          }}
        >
          {loading ? "Loading..." : value}
        </Text>
      </Card>
    </View>
  );
}
