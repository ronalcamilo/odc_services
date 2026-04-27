import { type ReactNode, useMemo } from "react";
import { ScrollView, StyleSheet, View, useColorScheme } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { getColors, spacing } from "@/lib/theme";

interface Props {
  children: ReactNode;
  scroll?: boolean;
  edges?: ReadonlyArray<Edge>;
  padded?: boolean;
}

export function Screen({ children, scroll, edges, padded = true }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  const padStyle = padded ? { padding: spacing.lg } : undefined;
  const Body = scroll ? ScrollView : View;
  const bodyProps = scroll
    ? {
        keyboardShouldPersistTaps: "handled" as const,
        contentContainerStyle: [styles.fill, padStyle],
      }
    : { style: [styles.fill, padStyle] };
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors.background }]}>
      <Body {...(bodyProps as object)}>{children}</Body>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
