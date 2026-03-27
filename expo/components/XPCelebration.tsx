import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import { Zap } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface XPCelebrationProps {
  visible: boolean;
  xp: number;
  message: string;
  onDismiss: () => void;
}

const PARTICLE_COUNT = 12;

export default function XPCelebration({ visible, xp, message, onDismiss }: XPCelebrationProps) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const xpCountAnim = useRef(new Animated.Value(0)).current;
  const shineAnim = useRef(new Animated.Value(0)).current;
  const particles = useRef(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (visible) {
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);

      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
      xpCountAnim.setValue(0);
      shineAnim.setValue(0);

      Animated.sequence([
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            damping: 8,
            stiffness: 200,
            mass: 0.8,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(xpCountAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.loop(
        Animated.timing(shineAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();

      particles.forEach((p, i) => {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
        const distance = 80 + Math.random() * 60;
        p.x.setValue(0);
        p.y.setValue(0);
        p.opacity.setValue(0);
        p.scale.setValue(0);

        Animated.sequence([
          Animated.delay(200 + i * 40),
          Animated.parallel([
            Animated.timing(p.x, {
              toValue: Math.cos(angle) * distance,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(p.y, {
              toValue: Math.sin(angle) * distance,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(p.opacity, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
              }),
              Animated.timing(p.opacity, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.spring(p.scale, {
                toValue: 1,
                useNativeDriver: true,
                damping: 6,
                stiffness: 300,
              }),
              Animated.timing(p.scale, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ]).start();
      });

      const dismissTimer = setTimeout(() => {
        handleDismiss();
      }, 3000);

      return () => clearTimeout(dismissTimer);
    }
  }, [visible]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss();
    });
  };

  if (!visible) return null;

  const PARTICLE_COLORS = ['#FFD700', '#FF6B35', '#10B981', '#60A5FA', '#F472B6', '#A78BFA'];

  return (
    <Pressable style={styles.overlay} onPress={handleDismiss}>
      <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]} />

      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.particle,
            {
              backgroundColor: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
              width: 8 + (i % 3) * 4,
              height: 8 + (i % 3) * 4,
              borderRadius: 4 + (i % 3) * 2,
              transform: [
                { translateX: p.x },
                { translateY: p.y },
                { scale: p.scale },
              ],
              opacity: p.opacity,
            },
          ]}
        />
      ))}

      <Animated.View
        style={[
          styles.card,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.shineOverlay,
            {
              transform: [
                {
                  translateX: shineAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-200, 200],
                  }),
                },
              ],
            },
          ]}
        />

        <View style={styles.iconRing}>
          <View style={styles.iconInner}>
            <Zap color="#FFD700" size={32} fill="#FFD700" />
          </View>
        </View>

        <Animated.Text
          style={[
            styles.xpText,
            {
              opacity: xpCountAnim,
              transform: [
                {
                  scale: xpCountAnim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0.5, 1.2, 1],
                  }),
                },
              ],
            },
          ]}
        >
          +{xp} XP
        </Animated.Text>

        <Text style={styles.messageText}>{message}</Text>

        <Pressable style={styles.continueBtn} onPress={handleDismiss}>
          <Text style={styles.continueBtnText}>Continue</Text>
        </Pressable>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    ...(Platform.OS === 'web' ? { position: 'fixed' as any } : {}),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  particle: {
    position: 'absolute',
  },
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 28,
    paddingHorizontal: 40,
    paddingVertical: 36,
    alignItems: 'center',
    width: SCREEN_WIDTH * 0.82,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  shineOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    transform: [{ skewX: '-20deg' }],
  },
  iconRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.4)',
  },
  iconInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  xpText: {
    fontSize: 42,
    fontWeight: '900' as const,
    color: '#FFD700',
    marginBottom: 8,
    letterSpacing: -1,
  },
  messageText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 24,
    opacity: 0.9,
  },
  continueBtn: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 24,
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: '#1A1A2E',
  },
});
