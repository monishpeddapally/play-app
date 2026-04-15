import { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Animated, Dimensions, BackHandler } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { AvatarId } from '@/types';
import { AVATARS } from '@/constants/avatars';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

const SCREEN_HEIGHT = Dimensions.get('window').height;
const DISMISS_THRESHOLD = 80;

interface Props {
  visible: boolean;
  currentAvatar?: AvatarId | null;
  onSelect: (avatarId: AvatarId) => void;
  onClose: () => void;
}

export default function AvatarPicker({ visible, currentAvatar, onSelect, onClose }: Props) {
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const offset = useRef(0);

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    } else {
      translateY.setValue(SCREEN_HEIGHT);
    }
  }, [visible]);

  // Android back button
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  const dismiss = () => {
    Animated.timing(translateY, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationY > 0) {
        translateY.setValue(e.translationY);
      }
    })
    .onEnd((e) => {
      if (e.translationY > DISMISS_THRESHOLD || e.velocityY > 500) {
        Animated.timing(translateY, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }).start(() => {
          onClose();
        });
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 8,
        }).start();
      }
    });

  if (!visible) return null;

  return (
    <View style={styles.fullScreen}>
      {/* Overlay — tap to dismiss */}
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={dismiss} />

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.handle} />
          <Text style={styles.title}>Choose Your Avatar</Text>
          <Text style={styles.subtitle}>Pick your cricket legend</Text>

          <View style={styles.grid}>
            {AVATARS.map((avatar) => {
              const isSelected = currentAvatar === avatar.id;
              return (
                <TouchableOpacity
                  key={avatar.id}
                  style={[styles.avatarCard, isSelected && styles.avatarCardSelected]}
                  activeOpacity={0.7}
                  onPress={() => onSelect(avatar.id)}
                >
                  <View style={[styles.imageWrapper, isSelected && styles.imageWrapperSelected]}>
                    <Image
                      source={avatar.image}
                      style={styles.avatarImage}
                      resizeMode="cover"
                    />
                  </View>
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.closeButton} onPress={dismiss}>
            <Text style={styles.closeText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 999,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: DARK.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: DARK.cardBorder,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: DARK.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  avatarCard: {
    width: '23%',
    alignItems: 'center',
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: DARK.cardBorder,
  },
  avatarCardSelected: {
    borderColor: DARK.green,
    backgroundColor: DARK.green + '12',
  },
  imageWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: DARK.cardBorder,
  },
  imageWrapperSelected: {
    borderColor: DARK.green,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '800',
  },
  closeButton: {
    backgroundColor: DARK.green,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
});
