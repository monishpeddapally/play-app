import { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  TouchableWithoutFeedback,
  Platform,
  Modal,
} from 'react-native';
import { AvatarId } from '@/types';
import { AVATARS } from '@/constants/avatars';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SHEET_HEIGHT = 420;
const DISMISS_THRESHOLD = 100;

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

interface Props {
  visible: boolean;
  currentAvatar?: AvatarId | null;
  onSelect: (avatarId: AvatarId) => void;
  onClose: () => void;
}

export default function AvatarPicker({ visible, currentAvatar, onSelect, onClose }: Props) {
  const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const isVisible = useRef(false);

  // Track the current translateY value for the pan responder
  const currentTranslateY = useRef(0);
  translateY.addListener(({ value }) => {
    currentTranslateY.current = value;
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only capture downward drags
        return gestureState.dy > 4;
      },
      onPanResponderMove: (_, gestureState) => {
        // Only allow dragging down (positive dy), clamped at 0
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > DISMISS_THRESHOLD || gestureState.vy > 0.5) {
          // Dismiss
          dismiss();
        } else {
          // Snap back
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
          }).start();
        }
      },
    })
  ).current;

  const show = () => {
    isVisible.current = true;
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const dismiss = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: SHEET_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isVisible.current = false;
      onClose();
    });
  };

  useEffect(() => {
    if (visible && !isVisible.current) {
      show();
    } else if (!visible && isVisible.current) {
      dismiss();
    }
  }, [visible]);

  if (!visible && !isVisible.current) return null;

  // Render inside a native Modal so the sheet sits above the custom tab bar
  // (which lives in its own absolute layer). Previously the sheet rendered
  // inside the Profile screen and the tab bar drew on top of the avatar
  // grid and Done button.
  return (
    <Modal
      visible={visible || isVisible.current}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={dismiss}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropOpacity.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }) },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          { transform: [{ translateY }] },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Handle */}
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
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
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: DARK.cardBorder,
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
