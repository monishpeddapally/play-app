import { KARMA_ACTIONS } from '@/constants/karma';
import { Game, KarmaPoint } from '@/types';
import Colors from '@/constants/colors';

export function computeStreak(karmaHistory: KarmaPoint[]): number {
  if (!karmaHistory || karmaHistory.length === 0) return 0;

  const dates = new Set(
    karmaHistory.map((k) => k.created_at.slice(0, 10))
  );

  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    if (dates.has(dateStr)) {
      streak++;
    } else if (i === 0) {
      // today might not have activity yet, skip
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function getXpRewardForGame(game: Game, userId?: string): number {
  if (userId && game.creator_id === userId) return KARMA_ACTIONS.GAME_CREATED;
  return KARMA_ACTIONS.GAME_JOINED;
}

export function getGamesToday(games: Game[]): Game[] {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return games.filter((g) => g.date === todayStr && (g.status === 'open' || g.status === 'full'));
}

export function computeLevel(totalPoints: number): number {
  return Math.floor(totalPoints / 100) + 1;
}

const SPORT_COLORS: Record<string, string> = {
  pickleball: '#10B981',
  tennis: '#F59E0B',
  badminton: '#8B5CF6',
  basketball: '#EF4444',
  volleyball: '#3B82F6',
  racquetball: '#EC4899',
  squash: '#14B8A6',
  'table tennis': '#F97316',
  swimming: '#06B6D4',
  'rock climbing': '#78716C',
  football: '#22C55E',
  soccer: '#22C55E',
  cricket: '#6366F1',
};

export function getSportColor(sport: string): string {
  return SPORT_COLORS[sport?.toLowerCase()] || Colors.light.primary;
}

export function getSportEmoji(sport: string): string {
  const s = sport?.toLowerCase() || '';
  if (s.includes('pickleball')) return '🏓';
  if (s.includes('tennis') && !s.includes('table')) return '🎾';
  if (s.includes('table tennis')) return '🏓';
  if (s.includes('badminton')) return '🏸';
  if (s.includes('basketball')) return '🏀';
  if (s.includes('volleyball')) return '🏐';
  if (s.includes('racquetball')) return '🎾';
  if (s.includes('squash')) return '🎾';
  if (s.includes('swimming')) return '🏊';
  if (s.includes('rock climbing') || s.includes('climbing')) return '🧗';
  if (s.includes('football') || s.includes('soccer')) return '⚽';
  if (s.includes('cricket')) return '🏏';
  return '🏅';
}

export function getLevelColor(level: string): string {
  switch (level?.toLowerCase()) {
    case 'beginner': return '#34C759';
    case 'intermediate': return '#FF9500';
    case 'advanced': return '#FF3B30';
    default: return Colors.light.secondaryText;
  }
}

export const GAMIFICATION_COLORS = {
  xpGreen: '#10B981',
  xpGold: '#F59E0B',
  streakOrange: '#F97316',
  levelPurple: '#8B5CF6',
};
