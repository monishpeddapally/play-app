import { Tabs } from "expo-router";
import { Compass, Users, CalendarCheck, User } from "lucide-react-native";
import React from "react";
import { Platform, StyleSheet } from "react-native";
import { GlassView } from "expo-glass-effect";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.light.primary,
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: insets.bottom + 16,
          left: 16,
          right: 16,
          height: 65,
          borderRadius: 24,
          paddingBottom: 8,
          paddingTop: 8,
          borderTopWidth: 0,
          elevation: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          ...(Platform.OS === 'ios' ? {
            backgroundColor: 'transparent',
          } : {
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
          }),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarBackground: () => (
          Platform.OS === 'ios' ? (
            <GlassView
              style={StyleSheet.absoluteFill}
              glassEffectStyle="regular"
            />
          ) : null
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, size }) => <CalendarCheck color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
