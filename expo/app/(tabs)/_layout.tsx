import { Tabs } from "expo-router";
import { Home, Swords, Users, User } from "lucide-react-native";
import React from "react";
import { StyleSheet, View, Pressable, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Colors, Typography } from "@/lib/design-system";
import { safeHaptics, Haptics } from "@/lib/haptics";

const TAB_ICONS = [Home, Swords, Users, User];

function AppleTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <BlurView
      intensity={40}
      tint="dark"
      style={[
        styles.tabBar,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {/* Top separator — hairline for glass edge */}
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
    </BlurView>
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
    // BlurView provides the translucent vibrancy — no opaque bg needed
    overflow: 'hidden',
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
