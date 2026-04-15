import { View, Text, Image, StyleSheet } from 'react-native';
import { AvatarId } from '@/types';
import { getAvatar } from '@/constants/avatars';

const DARK = {
  green: '#00D084',
};

interface Props {
  avatarId?: AvatarId | string | null;
  fallbackName?: string;
  size?: number;
}

export default function CricketAvatar({ avatarId, fallbackName, size = 40 }: Props) {
  const avatar = getAvatar(avatarId);

  if (!avatar) {
    // Fallback: initial circle
    return (
      <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.fallbackText, { fontSize: size * 0.42 }]}>
          {(fallbackName || 'U').charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
      <Image
        source={avatar.image}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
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
