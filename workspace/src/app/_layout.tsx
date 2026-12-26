import "react-native-reanimated";
import { useCallback, useState } from "react";
import { Stack, useSegments } from "expo-router";
import { SubscriptionWelcome } from "../features/subscriptions/SubscriptionWelcome";
import { SubscriptionGate } from "../features/subscriptions/SubscriptionGate";
import * as SplashScreen from "expo-splash-screen";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { queryClient } from "../lib/query";
import { useTheme } from "../theme";
import { Toast } from "../components/ui";
import { LaunchAnimation } from "../components/LaunchAnimation";
import { AuthProvider } from "../features/auth/AuthProvider";
export { ErrorBoundary } from "expo-router";

// Hold the native splash until the animated intro is on screen.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 150, fade: true });

export default function RootLayout() {
  const { isDark, colors: c } = useTheme();
  const [intro, setIntro] = useState(true);
  const segments = useSegments();
  const finishIntro = useCallback(() => setIntro(false), []);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style={isDark ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.background },
            }}
          />
          <Toast />
          {!intro && segments[0] !== "auth" && <SubscriptionGate />}
          {!intro && segments[0] === "(tabs)" && <SubscriptionWelcome />}
          {intro && <LaunchAnimation onDone={finishIntro} />}
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
