import { NavigationContainer } from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MobileBootstrap } from "@/hooks/MobileBootstrap";
import { queryClient } from "@/lib/queryClient";
import { Sentry } from "@/lib/sentry";
import { RootNavigator } from "@/navigation/RootNavigator";
import { linking } from "@/navigation/linking";

function ErrorFallback() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Text style={{ fontSize: 18, fontWeight: "600", marginBottom: 8 }}>
        Something went wrong.
      </Text>
      <Text style={{ color: "#666" }}>Restart the app or contact support.</Text>
    </View>
  );
}

export default function App() {
  return (
    <Sentry.ErrorBoundary fallback={<ErrorFallback />} showDialog={false}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <NavigationContainer linking={linking}>
            <RootNavigator />
            <MobileBootstrap />
            <StatusBar style="auto" />
          </NavigationContainer>
        </SafeAreaProvider>
      </QueryClientProvider>
    </Sentry.ErrorBoundary>
  );
}
