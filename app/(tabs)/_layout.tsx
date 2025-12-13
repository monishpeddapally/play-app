import { Tabs } from "expo-router";
import { Store, User, Calendar } from "lucide-react-native";
import React, { useEffect, useRef } from "react";
import { StyleSheet, View, Animated, Dimensions } from "react-native";
import { GlassView } from "expo-glass-effect";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const translateX = useRef(new Animated.Value(0)).current;
  
  const TAB_BAR_PADDING = 20;
  const TAB_BAR_WIDTH = SCREEN_WIDTH - (TAB_BAR_PADDING * 2);
  const TAB_COUNT = 3;
  const TAB_WIDTH = TAB_BAR_WIDTH / TAB_COUNT;
  const INDICATOR_MARGIN = 8;
  const INDICATOR_WIDTH = TAB_WIDTH - (INDICATOR_MARGIN * 2);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * TAB_WIDTH + INDICATOR_MARGIN,
      useNativeDriver: true,
      damping: 12,
      stiffness: 400,
      mass: 0.6,
    }).start();
  }, [state.index, TAB_WIDTH, translateX]);

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          bottom: insets.bottom + 16,
          left: TAB_BAR_PADDING,
          right: TAB_BAR_PADDING,
        },
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.98)' }]} />
      <GlassView
        style={StyleSheet.absoluteFill}
        glassEffectStyle="regular"
      />
      
      <Animated.View
        style={[
          styles.indicator,
          {
            width: INDICATOR_WIDTH,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.9)' }]} />
        <GlassView
          style={StyleSheet.absoluteFill}
          glassEffectStyle="regular"
        />
      </Animated.View>

      <View style={styles.tabsRow}>
        {state.routes.slice(0, 3).map((route, index) => {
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

          let IconComponent = Store;
          if (index === 1) IconComponent = Calendar;
          if (index === 2) IconComponent = User;

          const color = isFocused ? '#10B981' : '#1F2937';

          return (
            <View key={route.key} style={styles.tab} onTouchEnd={onPress}>
              <IconComponent color={color} size={30} strokeWidth={2.5} />
              <Animated.Text
                style={[
                  styles.tabLabel,
                  { color },
                ]}
              >
                {options.title}
              </Animated.Text>
            </View>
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
          title: "Venues",
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
        }}
      />
      <Tabs.Screen
        name="activity"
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
    height: 80,
    borderRadius: 42,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 25,
    elevation: 8,
  },
  indicator: {
    position: 'absolute',
    height: 64,
    top: 8,
    borderRadius: 32,
    overflow: 'hidden',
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
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
});
