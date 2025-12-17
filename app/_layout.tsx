import 'react-native-get-random-values';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Animated, Image, Platform } from "react-native";
import { BookingsProvider } from "@/providers/BookingsProvider";
import { ActivitiesProvider } from "@/providers/ActivitiesProvider";
import { UserProvider } from "@/providers/UserProvider";
import { trpc, trpcClient } from "@/lib/trpc";
import { initializeDB } from "@/backend/db";

let PaymentProvider: React.ComponentType<{ children: React.ReactNode }>;

if (Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  PaymentProvider = require('@/providers/PaymentProvider').PaymentProvider;
} else {
  const WebPaymentProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  WebPaymentProvider.displayName = 'WebPaymentProvider';
  PaymentProvider = WebPaymentProvider;
}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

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
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <PaymentProvider>
            <BookingsProvider>
              <ActivitiesProvider>
                <GestureHandlerRootView style={styles.container}>
                  <RootLayoutNav />
                </GestureHandlerRootView>
              </ActivitiesProvider>
            </BookingsProvider>
          </PaymentProvider>
        </UserProvider>
      </QueryClientProvider>
    </trpc.Provider>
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
