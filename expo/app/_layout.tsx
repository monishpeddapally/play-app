import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { StyleSheet, View, Image, StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { initializeDB } from "@/backend/db";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FriendsProvider } from "@/providers/FriendsProvider";
import { GamesProvider } from "@/providers/GamesProvider";
import { UserProvider } from "@/providers/UserProvider";
// Sentry is a native module — it only works in dev/prod builds, not Expo Go.
// Use a require so the import doesn't break when running in Expo Go.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Sentry: any = isExpoGo ? null : require("@sentry/react-native");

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

// expo-router calls SplashScreen._internal_preventAutoHideAsync /
// _internal_maybeHideAsync as floating promises on every mount
// (renderRootComponent.js, router-store.js). After the native splash is
// already hidden (Fast Refresh, error-boundary retry, Sentry's wrap
// double-mount) the underlying native call rejects with
// "No native splash screen registered for given view controller".
// It's harmless — patch expo-router's splash wrapper so those promises
// resolve instead of rejecting. This stops the rejection at the source,
// before any tracker/LogBox/ErrorUtils path sees it.
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const routerSplash = require('expo-router/build/utils/splash');
  const SPLASH_NOISE = 'No native splash screen registered';
  const wrap = <T extends (...args: any[]) => Promise<any>>(fn: T): T =>
    (async (...args: any[]) => {
      try {
        return await fn(...args);
      } catch (e: any) {
        if ((e?.message || String(e)).includes(SPLASH_NOISE)) return undefined;
        throw e;
      }
    }) as unknown as T;
  if (typeof routerSplash._internal_preventAutoHideAsync === 'function') {
    routerSplash._internal_preventAutoHideAsync = wrap(
      routerSplash._internal_preventAutoHideAsync,
    );
  }
  if (typeof routerSplash._internal_maybeHideAsync === 'function') {
    routerSplash._internal_maybeHideAsync = wrap(
      routerSplash._internal_maybeHideAsync,
    );
  }
} catch {
  // If the path ever moves, fail open — error is cosmetic.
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
        name="game-created/[id]"
        options={{
          headerShown: false,
          presentation: "modal",
          gestureEnabled: false,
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
        if (__DEV__) console.log('Initializing database...');
        await initializeDB();
        if (__DEV__) console.log('Database initialized successfully');
      } catch (error) {
        Sentry?.captureException(error);
        if (__DEV__) console.error('Database initialization error:', error);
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
