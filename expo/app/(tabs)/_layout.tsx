import { Tabs } from "expo-router";
import { Home, Swords, Users, User } from "lucide-react-native";
import React, { useEffect, useRef } from "react";
import { StyleSheet, View, Animated, Dimensions, Pressable, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TAB_ICONS = [Home, Swords, Users, User];

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const translateX = useRef(new Animated.Value(0)).current;

  const TAB_BAR_PADDING = 20;
  const TAB_BAR_WIDTH = SCREEN_WIDTH - (TAB_BAR_PADDING * 2);
  const TAB_COUNT = 4;
  const TAB_WIDTH = TAB_BAR_WIDTH / TAB_COUNT;
  const INDICATOR_MARGIN = 4;
  const INDICATOR_WIDTH = TAB_WIDTH - (INDICATOR_MARGIN * 2);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * TAB_WIDTH + INDICATOR_MARGIN,
      useNativeDriver: true,
      damping: 12,
      stiffness: 350,
      mass: 0.5,
    }).start();
  }, [state.index, TAB_WIDTH, translateX]);

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          bottom: insets.bottom + 12,
          left: TAB_BAR_PADDING,
          right: TAB_BAR_PADDING,
        },
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A2028' }]} />

      <Animated.View
        style={[
          styles.indicator,
          {
            width: INDICATOR_WIDTH,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 208, 132, 0.1)' }]} />
      </Animated.View>

      <View style={styles.tabsRow}>
        {state.routes.slice(0, TAB_COUNT).map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const IconComponent = TAB_ICONS[index] || Home;
          const color = isFocused ? '#00D084' : '#8899A6';

          return (
            <Pressable key={route.key} style={styles.tab} onPress={onPress}>
              <View style={styles.tabIconWrap}>
                <IconComponent color={color} size={24} strokeWidth={1.5} />
              </View>
              <Animated.Text
                style={[
                  styles.tabLabel,
                  { color },
                ]}
              >
                {options.title}
              </Animated.Text>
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
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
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
      {/* Hide bookings tab */}
      <Tabs.Screen
        name="bookings"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    backgroundColor: '#1A2028',
    borderWidth: 1,
    borderColor: '#2A3040',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  indicator: {
    position: 'absolute',
    height: 56,
    top: 6,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(0, 208, 132, 0.25)',
    shadowColor: '#00D084',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  tabIconWrap: {
    position: 'relative',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 5,
  },
});
