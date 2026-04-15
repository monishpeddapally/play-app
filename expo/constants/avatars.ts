import { AvatarId } from '@/types';

export interface AvatarOption {
  id: AvatarId;
  name: string;
  number: string;
  bgColor: string;       // primary jersey color
  accentColor: string;    // secondary color
  emoji: string;          // cricket action emoji
  role: string;           // playing role
}

export const AVATARS: AvatarOption[] = [
  {
    id: 'rohit',
    name: 'Rohit',
    number: '45',
    bgColor: '#1A3A8F',    // Mumbai Indians blue
    accentColor: '#D4AF37', // gold
    emoji: '🏏',
    role: 'Opener',
  },
  {
    id: 'kohli',
    name: 'Kohli',
    number: '18',
    bgColor: '#D32F2F',    // RCB red
    accentColor: '#FFD700',
    emoji: '💪',
    role: 'Chase Master',
  },
  {
    id: 'dhoni',
    name: 'Dhoni',
    number: '7',
    bgColor: '#F9A825',    // CSK yellow
    accentColor: '#1565C0',
    emoji: '🧤',
    role: 'Captain',
  },
  {
    id: 'pant',
    name: 'Pant',
    number: '17',
    bgColor: '#1565C0',    // DC blue
    accentColor: '#E53935',
    emoji: '⚡',
    role: 'Wicket Keeper',
  },
  {
    id: 'bumrah',
    name: 'Bumrah',
    number: '93',
    bgColor: '#1A3A8F',    // MI blue
    accentColor: '#64B5F6',
    emoji: '🔥',
    role: 'Fast Bowler',
  },
  {
    id: 'jadeja',
    name: 'Jadeja',
    number: '8',
    bgColor: '#F9A825',    // CSK yellow
    accentColor: '#388E3C',
    emoji: '⚔️',
    role: 'All-Rounder',
  },
  {
    id: 'surya',
    name: 'Surya',
    number: '63',
    bgColor: '#1A3A8F',    // MI blue
    accentColor: '#FF6F00',
    emoji: '🌟',
    role: '360° Player',
  },
  {
    id: 'hardik',
    name: 'Hardik',
    number: '33',
    bgColor: '#004D40',    // GT teal
    accentColor: '#FFB300',
    emoji: '💎',
    role: 'All-Rounder',
  },
];

export const AVATAR_MAP: Record<AvatarId, AvatarOption> = Object.fromEntries(
  AVATARS.map(a => [a.id, a])
) as Record<AvatarId, AvatarOption>;

export function getAvatar(id?: AvatarId | string | null): AvatarOption | null {
  if (!id) return null;
  return AVATAR_MAP[id as AvatarId] || null;
}
