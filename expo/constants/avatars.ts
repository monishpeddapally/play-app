import { ImageSourcePropType } from 'react-native';
import { AvatarId } from '@/types';

export interface AvatarOption {
  id: AvatarId;
  name: string;
  role: string;
  image: ImageSourcePropType;
}

// Static requires for Metro bundler (cannot be dynamic)
const AVATAR_IMAGES: Record<AvatarId, ImageSourcePropType> = {
  rohit: require('@/assets/avatars/rohit.png'),
  kohli: require('@/assets/avatars/kohli.png'),
  dhoni: require('@/assets/avatars/dhoni.png'),
  pant: require('@/assets/avatars/pant.png'),
  bumrah: require('@/assets/avatars/bumrah.png'),
  jadeja: require('@/assets/avatars/jadeja.png'),
  surya: require('@/assets/avatars/surya.png'),
  hardik: require('@/assets/avatars/hardik.png'),
};

export const AVATARS: AvatarOption[] = [
  { id: 'rohit', name: 'Rohit', role: 'Hitman', image: AVATAR_IMAGES.rohit },
  { id: 'kohli', name: 'Kohli', role: 'King', image: AVATAR_IMAGES.kohli },
  { id: 'dhoni', name: 'Dhoni', role: 'Captain', image: AVATAR_IMAGES.dhoni },
  { id: 'pant', name: 'Pant', role: 'Rishabh', image: AVATAR_IMAGES.pant },
  { id: 'bumrah', name: 'Bumrah', role: 'Boom', image: AVATAR_IMAGES.bumrah },
  { id: 'jadeja', name: 'Jadeja', role: 'Sir', image: AVATAR_IMAGES.jadeja },
  { id: 'surya', name: 'Surya', role: 'Mr. 360', image: AVATAR_IMAGES.surya },
  { id: 'hardik', name: 'Hardik', role: 'HP', image: AVATAR_IMAGES.hardik },
];

export const AVATAR_MAP: Record<AvatarId, AvatarOption> = Object.fromEntries(
  AVATARS.map(a => [a.id, a])
) as Record<AvatarId, AvatarOption>;

export function getAvatar(id?: AvatarId | string | null): AvatarOption | null {
  if (!id) return null;
  return AVATAR_MAP[id as AvatarId] || null;
}
