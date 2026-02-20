import 'react-native-get-random-values';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Image, StatusBar } from "react-native";
import { BookingsProvider } from "@/providers/BookingsProvider";
import { GamesProvider } from "@/providers/GamesProvider";
import { UserProvider } from "@/providers/UserProvider";
import { StripeProvider } from "@/providers/StripeProvider";
import { FriendsProvider } from "@/providers/FriendsProvider";
import { KarmaProvider } from "@/providers/KarmaProvider";
import { StreakProvider, useStreak } from "@/providers/StreakProvider";
import { trpc, trpcClient } from "@/lib/trpc";
import { initializeDB } from "@/backend/db";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import XPCelebration from "@/components/XPCelebration";

SplashScreen.preventAutoHideAsync();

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
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
      <Stack.Screen
        name="venue/[id]"
        options={{
          title: "Venue Details",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="auth"
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />

      <Stack.Screen
        name="booking-confirmation"
        options={{
          headerShown: false,
          presentation: "card",
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="manage-venues"
        options={{
          headerShown: false,
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="admin-venues"
        options={{
          title: "Manage All Venues",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="manage-slots"
        options={{
          title: "Manage Slots",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          title: "Settings",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="admin-venue-slots/[id]"
        options={{
          title: "Manage Slots",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="create-game"
        options={{
          title: "Create Game",
          presentation: "modal",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="game/[id]"
        options={{
          title: "Game Details",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="friends"
        options={{
          title: "Friends",
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="karma"
        options={{
          title: "Karma",
          headerShown: false,
          presentation: "card",
        }}
      />
      <Stack.Screen
        name="player/[id]"
        options={{
          title: "Player Profile",
          presentation: "card",
        }}
      />
    </Stack>
  );
}

function CelebrationOverlay() {
  const { showCelebration, celebrationXP, celebrationMessage, dismissCelebration } = useStreak();
  return (
    <XPCelebration
      visible={showCelebration}
      xp={celebrationXP}
      message={celebrationMessage}
      onDismiss={dismissCelebration}
    />
  );
}

export default function RootLayout() {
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
    SplashScreen.hideAsync();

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
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <StripeProvider>
              <BookingsProvider>
                <GamesProvider>
                  <FriendsProvider>
                    <KarmaProvider>
                      <StreakProvider>
                        <GestureHandlerRootView style={styles.container}>
                          <RootLayoutNav />
                          <CelebrationOverlay />
                        </GestureHandlerRootView>
                      </StreakProvider>
                    </KarmaProvider>
                  </FriendsProvider>
                </GamesProvider>
              </BookingsProvider>
            </StripeProvider>
          </UserProvider>
        </QueryClientProvider>
      </trpc.Provider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  welcomeContainer: {
    flex: 1,
    backgroundColor: '#10B981',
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
