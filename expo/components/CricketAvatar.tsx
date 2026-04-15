import { View, Image, StyleSheet } from 'react-native';
import { AvatarId } from '@/types';
import { getAvatar, AVATAR_MAP } from '@/constants/avatars';

interface Props {
  avatarId?: AvatarId | string | null;
  fallbackName?: string;
  size?: number;
}

export default function CricketAvatar({ avatarId, fallbackName, size = 40 }: Props) {
  // Default to Kohli avatar when none is set
  const avatar = getAvatar(avatarId) || AVATAR_MAP.kohli;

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

});
