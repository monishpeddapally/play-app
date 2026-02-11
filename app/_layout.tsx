import 'react-native-get-random-values';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Animated, Image } from "react-native";
import { BookingsProvider } from "@/providers/BookingsProvider";
import { GamesProvider } from "@/providers/GamesProvider";
import { UserProvider } from "@/providers/UserProvider";
import { StripeProvider } from "@/providers/StripeProvider";
import { trpc, trpcClient } from "@/lib/trpc";
import { initializeDB } from "@/backend/db";
import { ErrorBoundary } from "@/components/ErrorBoundary";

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
    </Stack>
  );
}

export default function RootLayout() {
  const [showWelcome, setShowWelcome] = useState(true);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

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
    
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.delay(1200),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowWelcome(false);
    });
  }, [fadeAnim]);

  if (showWelcome) {
    return (
      <View style={styles.welcomeContainer}>
        <Animated.View style={[styles.welcomeContent, { opacity: fadeAnim }]}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <StripeProvider>
              <BookingsProvider>
                <GamesProvider>
                  <GestureHandlerRootView style={styles.container}>
                    <RootLayoutNav />
                  </GestureHandlerRootView>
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
