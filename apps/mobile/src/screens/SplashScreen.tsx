import { ActivityIndicator, View, useColorScheme } from "react-native";

import { getColors } from "@/lib/theme";

export default function SplashScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.background,
      }}
    >
      <ActivityIndicator color={colors.foreground} size="large" />
    </View>
  );
}
