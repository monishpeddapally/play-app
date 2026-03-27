export const STREAK_KEY = 'user_streak_data';

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  streakFreezes: number;
  totalActiveDays: number;
}

export const DEFAULT_STREAK: StreakData = {
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: '',
  streakFreezes: 0,
  totalActiveDays: 0,
};

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  type: 'book_venue' | 'join_game' | 'create_game' | 'add_friend' | 'visit_app';
  target: number;
  icon: string;
}

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'daily_visit',
    title: 'Show Up',
    description: 'Open the app today',
    xpReward: 5,
    type: 'visit_app',
    target: 1,
    icon: 'eye',
  },
  {
    id: 'daily_book',
    title: 'Court Time',
    description: 'Book a venue',
    xpReward: 30,
    type: 'book_venue',
    target: 1,
    icon: 'calendar-check',
  },
  {
    id: 'daily_join',
    title: 'Team Player',
    description: 'Join a pickup game',
    xpReward: 25,
    type: 'join_game',
    target: 1,
    icon: 'users',
  },
  {
    id: 'daily_create',
    title: 'Game Master',
    description: 'Create a new game',
    xpReward: 35,
    type: 'create_game',
    target: 1,
    icon: 'plus-circle',
  },
  {
    id: 'daily_friend',
    title: 'Social Butterfly',
    description: 'Add a new friend',
    xpReward: 15,
    type: 'add_friend',
    target: 1,
    icon: 'user-plus',
  },
];

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  requirement: number;
  type: 'games_played' | 'games_hosted' | 'bookings' | 'friends' | 'streak' | 'xp';
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_game', title: 'First Rally', description: 'Join your first game', icon: 'zap', xpReward: 50, requirement: 1, type: 'games_played', tier: 'bronze' },
  { id: 'games_5', title: 'Regular', description: 'Play 5 games', icon: 'target', xpReward: 100, requirement: 5, type: 'games_played', tier: 'silver' },
  { id: 'games_25', title: 'Dedicated', description: 'Play 25 games', icon: 'award', xpReward: 300, requirement: 25, type: 'games_played', tier: 'gold' },
  { id: 'games_100', title: 'Centurion', description: 'Play 100 games', icon: 'crown', xpReward: 1000, requirement: 100, type: 'games_played', tier: 'diamond' },
  { id: 'host_1', title: 'Organizer', description: 'Host your first game', icon: 'flag', xpReward: 50, requirement: 1, type: 'games_hosted', tier: 'bronze' },
  { id: 'host_10', title: 'Event Planner', description: 'Host 10 games', icon: 'star', xpReward: 200, requirement: 10, type: 'games_hosted', tier: 'silver' },
  { id: 'host_50', title: 'Community Leader', description: 'Host 50 games', icon: 'trophy', xpReward: 500, requirement: 50, type: 'games_hosted', tier: 'gold' },
  { id: 'book_1', title: 'First Booking', description: 'Make your first booking', icon: 'calendar', xpReward: 50, requirement: 1, type: 'bookings', tier: 'bronze' },
  { id: 'book_10', title: 'Frequent Booker', description: 'Make 10 bookings', icon: 'calendar-check', xpReward: 200, requirement: 10, type: 'bookings', tier: 'silver' },
  { id: 'friends_5', title: 'Squad Builder', description: 'Add 5 friends', icon: 'users', xpReward: 100, requirement: 5, type: 'friends', tier: 'bronze' },
  { id: 'friends_20', title: 'Networker', description: 'Add 20 friends', icon: 'globe', xpReward: 300, requirement: 20, type: 'friends', tier: 'silver' },
  { id: 'streak_3', title: 'Getting Started', description: '3-day streak', icon: 'flame', xpReward: 50, requirement: 3, type: 'streak', tier: 'bronze' },
  { id: 'streak_7', title: 'Week Warrior', description: '7-day streak', icon: 'flame', xpReward: 150, requirement: 7, type: 'streak', tier: 'silver' },
  { id: 'streak_30', title: 'Monthly Master', description: '30-day streak', icon: 'flame', xpReward: 500, requirement: 30, type: 'streak', tier: 'gold' },
  { id: 'streak_100', title: 'Unstoppable', description: '100-day streak', icon: 'flame', xpReward: 2000, requirement: 100, type: 'streak', tier: 'diamond' },
  { id: 'xp_500', title: 'Rising Star', description: 'Earn 500 XP', icon: 'trending-up', xpReward: 50, requirement: 500, type: 'xp', tier: 'bronze' },
  { id: 'xp_2000', title: 'All-Star', description: 'Earn 2000 XP', icon: 'star', xpReward: 200, requirement: 2000, type: 'xp', tier: 'silver' },
  { id: 'xp_5000', title: 'Legend', description: 'Earn 5000 XP', icon: 'crown', xpReward: 500, requirement: 5000, type: 'xp', tier: 'gold' },
];

export const TIER_COLORS = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  diamond: '#B9F2FF',
} as const;

export const TIER_BG = {
  bronze: '#FDF0E2',
  silver: '#F0F0F0',
  gold: '#FFF8E1',
  diamond: '#E8F8FF',
} as const;

export const LEAGUE_TIERS = [
  { name: 'Bronze', minXP: 0, maxXP: 199, color: '#CD7F32', bg: '#FDF0E2' },
  { name: 'Silver', minXP: 200, maxXP: 499, color: '#8E8E93', bg: '#F0F0F0' },
  { name: 'Gold', minXP: 500, maxXP: 1499, color: '#FFB800', bg: '#FFF8E1' },
  { name: 'Emerald', minXP: 1500, maxXP: 4999, color: '#10B981', bg: '#E8F5F0' },
  { name: 'Diamond', minXP: 5000, maxXP: Infinity, color: '#60A5FA', bg: '#EFF6FF' },
] as const;

export function getLeagueForXP(xp: number) {
  for (let i = LEAGUE_TIERS.length - 1; i >= 0; i--) {
    if (xp >= LEAGUE_TIERS[i].minXP) return LEAGUE_TIERS[i];
  }
  return LEAGUE_TIERS[0];
}

export function getNextLeague(xp: number) {
  const current = getLeagueForXP(xp);
  const idx = LEAGUE_TIERS.indexOf(current);
  if (idx < LEAGUE_TIERS.length - 1) return LEAGUE_TIERS[idx + 1];
  return null;
}

export function getLeagueProgress(xp: number): number {
  const current = getLeagueForXP(xp);
  const next = getNextLeague(xp);
  if (!next) return 100;
  const range = next.minXP - current.minXP;
  const progress = xp - current.minXP;
  return Math.min(100, Math.max(0, (progress / range) * 100));
}

export function getTodayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
