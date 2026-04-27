import { forwardRef, useMemo } from "react";
import { TextInput, type TextInputProps, useColorScheme } from "react-native";

import { getColors, fontSize, radius, spacing } from "@/lib/theme";

interface Props extends TextInputProps {
  error?: boolean;
}

export const Input = forwardRef<TextInput, Props>(function Input({ error, style, ...rest }, ref) {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.mutedForeground}
      style={[
        {
          color: colors.foreground,
          backgroundColor: colors.background,
          borderColor: error ? colors.destructive : colors.input,
          borderWidth: 1,
          borderRadius: radius.md,
          fontSize: fontSize.base,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 2,
        },
        style,
      ]}
      {...rest}
    />
  );
});
