import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AppTabs } from "./AppTabs";
import { AuthStack } from "./AuthStack";
import type { RootStackParamList } from "./types";

import { useMe } from "@/hooks/useMe";
import SplashScreen from "@/screens/SplashScreen";
import ChangePasswordScreen from "@/screens/auth/ChangePasswordScreen";
import { useAuthStore } from "@/stores/auth";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  useMe();

  let route: keyof RootStackParamList = "Splash";
  if (!hasHydrated) route = "Splash";
  else if (!accessToken) route = "Auth";
  else if (!user) route = "Splash";
  else if (user.mustChangePassword) route = "ChangePassword";
  else route = "App";

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {route === "Splash" && <Stack.Screen name="Splash" component={SplashScreen} />}
      {route === "Auth" && <Stack.Screen name="Auth" component={AuthStack} />}
      {route === "ChangePassword" && (
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      )}
      {route === "App" && <Stack.Screen name="App" component={AppTabs} />}
    </Stack.Navigator>
  );
}
