import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import * as SystemUI from "expo-system-ui";
import { StyleSheet, View, Image, StatusBar } from "react-native";
// Sentry is a native module — it only works in dev/prod builds, not Expo Go.
// Use a require so the import doesn't break when running in Expo Go.
import Constants, { ExecutionEnvironment } from "expo-constants";
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const Sentry: any = isExpoGo ? null : require("@sentry/react-native");

import { GamesProvider } from "@/providers/GamesProvider";
import { UserProvider } from "@/providers/UserProvider";
import { FriendsProvider } from "@/providers/FriendsProvider";
import { initializeDB } from "@/backend/db";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Sentry crash reporting — no-op if DSN isn't set or we're in Expo Go.
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const sentryEnabled = !!SENTRY_DSN && !isExpoGo && Sentry;
if (sentryEnabled) {
  Sentry.init({
    dsn: SENTRY_DSN,
    debug: false,
    enableAutoSessionTracking: true,
    // Sample 20% of traces in production. Adjust if volume grows.
    tracesSampleRate: 0.2,
  });
}

// Set native root view background to match app theme — prevents white flash
// during navigation transitions (industry best practice for dark-themed apps)
SystemUI.setBackgroundColorAsync('#0F1419');

// Custom dark navigation theme matching our design system
const AppNavigationTheme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: '#00D084',
    background: '#0F1419',
    card: '#1A2028',
    text: '#FFFFFF',
    border: '#2A3038',
    notification: '#00D084',
  },
};

// Keep the native splash visible until the first paint. Catch the rejection
// that happens during Fast Refresh (when the splash was already hidden on a
// previous render) — it's harmless and the error would crash dev reloads.
SplashScreen.preventAutoHideAsync().catch(() => {});

// expo-router (renderRootComponent, router-store) internally calls
// SplashScreen._internal_preventAutoHideAsync / _internal_maybeHideAsync as
// floating promises on every mount. After the splash is gone (fast refresh,
// error boundary retry, Sentry wrap double-mount) those reject with
// "No native splash screen registered for given view controller".
// Harmless — filter just that one message everywhere it might surface.
const SPLASH_NOISE = 'No native splash screen registered';

// (1) Re-install Hermes' promise-rejection tracker with a wrapped onUnhandled.
// @expo/metro-runtime already installed one that routes to LogBox.addException
// (bypassing ErrorUtils); calling enablePromiseRejectionTracker again replaces
// the active handler with ours.
const hermes: any = (globalThis as any).HermesInternal;
if (__DEV__ && hermes?.enablePromiseRejectionTracker && hermes?.hasPromise?.()) {
  try {
    const ExceptionsManager = require('@expo/metro-runtime/build/error-overlay/modules/ExceptionsManager').default;
    hermes.enablePromiseRejectionTracker({
      allRejections: true,
      onUnhandled: (id: number, rejection: any) => {
        const msg = rejection?.message || String(rejection ?? '');
        if (msg.includes(SPLASH_NOISE)) return;
        // Re-create the same rejection error metro-runtime would have built.
        const prefix = `Uncaught (in promise, id: ${id})`;
        const err: any = new Error(`${prefix} ${msg}`, { cause: rejection });
        err.stack = rejection?.stack
          ? `${prefix} ${rejection.stack}`
          : `${prefix} ${msg}`;
        ExceptionsManager.handleException(err);
      },
      onHandled: (id: number) => {
        console.warn(
          `Promise rejection handled (id: ${id})\nThis means you can ignore any previous messages of the form "Uncaught (in promise, id: ${id})"`,
        );
      },
    });
  } catch {
    // If the metro-runtime path moves, fall through — other filters below still help.
  }
}

// (2) Belt-and-suspenders: wrap ErrorUtils global handler for anything that
// still flows through it.
const __origGlobalHandler = (globalThis as any).ErrorUtils?.getGlobalHandler?.();
if ((globalThis as any).ErrorUtils?.setGlobalHandler && __origGlobalHandler) {
  (globalThis as any).ErrorUtils.setGlobalHandler((err: any, isFatal: boolean) => {
    const msg = err?.message || String(err);
    if (msg.includes(SPLASH_NOISE)) return;
    __origGlobalHandler(err, isFatal);
  });
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: '#0F1419' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { color: '#FFFFFF' },
        contentStyle: { backgroundColor: '#0F1419' },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
      <Stack.Screen
        name="auth"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          headerShown: false,
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="create-game"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="game/[id]"
        options={{
          headerShown: false,
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="player/[id]"
        options={{
          headerShown: false,
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="onboarding"
        options={{
          headerShown: false,
          presentation: "modal",
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="cricket-profile"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="rate-players"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="post-match/[id]"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
    </Stack>
  );
}


function RootLayout() {
  const [showWelcome, setShowWelcome] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      try {
        console.log('Initializing database...');
        await initializeDB();
        console.log('Database initialized successfully');
      } catch (error) {
        console.error('Database initialization error:', error);
      }
    };

    initialize();
    // Hiding can reject with "No native splash screen registered" when the
    // splash is already gone (Fast Refresh, hot reload, or a second mount).
    // Swallow — this is purely cosmetic at this point.
    SplashScreen.hideAsync().catch(() => {});

    // Simple timeout-based splash — reliable on all platforms
    const timer = setTimeout(() => {
      setShowWelcome(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  if (showWelcome) {
    return (
      <View style={styles.welcomeContainer}>
        <View style={styles.welcomeContent}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <StatusBar barStyle="light-content" backgroundColor="#0F1419" />
      <ThemeProvider value={AppNavigationTheme}>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <GamesProvider>
              <FriendsProvider>
                <GestureHandlerRootView style={styles.container}>
                  <RootLayoutNav />
                </GestureHandlerRootView>
              </FriendsProvider>
            </GamesProvider>
          </UserProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F1419',
  },
  welcomeContainer: {
    flex: 1,
    backgroundColor: '#0F1419',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
});

// Wrap root with Sentry so it captures uncaught errors. Falls back to a plain
// export when running in Expo Go or when no DSN is configured.
export default sentryEnabled ? Sentry.wrap(RootLayout) : RootLayout;
