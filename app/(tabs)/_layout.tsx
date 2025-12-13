import { Tabs } from "expo-router";
import { Store, User } from "lucide-react-native";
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
          bottom: insets.bottom + 20,
          left: 20,
          right: 20,
          height: 70,
          borderRadius: 28,
          paddingBottom: 12,
          paddingTop: 12,
          borderTopWidth: 0,
          elevation: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 20,
          ...(Platform.OS === 'ios' ? {
            backgroundColor: 'transparent',
          } : {
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
          }),
        },
        tabBarLabelStyle: {
          fontSize: 12,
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
          title: "Venues",
          tabBarIcon: ({ color, size }) => <Store color={color} size={size} />,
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
