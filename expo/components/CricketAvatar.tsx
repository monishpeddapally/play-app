import { View, Text, StyleSheet } from 'react-native';
import { AvatarId } from '@/types';
import { getAvatar } from '@/constants/avatars';

const DARK = {
  green: '#00D084',
  card: '#1A2028',
  secondaryText: '#8E8E93',
};

interface Props {
  avatarId?: AvatarId | string | null;
  fallbackName?: string;
  size?: number;
}

export default function CricketAvatar({ avatarId, fallbackName, size = 40 }: Props) {
  const avatar = getAvatar(avatarId);

  if (!avatar) {
    // Fallback: initial circle (old behavior)
    return (
      <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.fallbackText, { fontSize: size * 0.42 }]}>
          {(fallbackName || 'U').charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }

  const numberSize = size * 0.36;
  const emojiSize = size * 0.28;
  const nameSize = size >= 60 ? 10 : 0; // only show name on larger sizes

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatar.bgColor,
        },
      ]}
    >
      {/* Jersey number */}
      <Text
        style={[
          styles.number,
          {
            fontSize: numberSize,
            color: avatar.accentColor,
          },
        ]}
      >
        {avatar.number}
      </Text>

      {/* Action emoji in corner */}
      <View style={[styles.emojiBadge, { bottom: -1, right: -1, width: size * 0.38, height: size * 0.38, borderRadius: size * 0.19 }]}>
        <Text style={{ fontSize: emojiSize }}>{avatar.emoji}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  number: {
    fontWeight: '900',
    letterSpacing: -1,
  },
  emojiBadge: {
    position: 'absolute',
    backgroundColor: '#0F1419',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0F1419',
  },
  fallback: {
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
