import { Tabs } from "expo-router";
import { Home, Swords, Users, User } from "lucide-react-native";
import React from "react";
import { StyleSheet, View, Pressable, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Colors, Typography } from "@/lib/design-system";
import { safeHaptics, Haptics } from "@/lib/haptics";

const TAB_ICONS = [Home, Swords, Users, User];

function AppleTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.tabBar,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {/* Top separator */}
      <View style={styles.tabBarSeparator} />

      <View style={styles.tabsRow}>
        {state.routes.slice(0, 4).map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate(route.name);
            }
          };

          const IconComponent = TAB_ICONS[index] || Home;
          const color = isFocused ? Colors.tint : Colors.secondaryLabel;

          return (
            <Pressable key={route.key} style={styles.tab} onPress={onPress}>
              <IconComponent color={color} size={22} strokeWidth={isFocused ? 2 : 1.5} />
              <Text
                style={[
                  styles.tabLabel,
                  { color },
                  isFocused && styles.tabLabelActive,
                ]}
              >
                {options.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppleTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Matches",
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: "Friends",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(28, 28, 30, 0.88)',
    // Mimic native tab bar blur — on iOS this looks like vibrancy
    ...Platform.select({
      ios: {
        // Note: true blur needs BlurView, but translucent bg is a good approximation
      },
      default: {},
    }),
  },
  tabBarSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  tabLabel: {
    ...Typography.caption2,
    marginTop: 2,
  },
  tabLabelActive: {
    fontWeight: '500',
  },
});
