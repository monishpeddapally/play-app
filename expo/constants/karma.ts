export const KARMA_ACTIONS = {
  BOOKING_COMPLETED: 50,
  GAME_JOINED: 30,
  GAME_CREATED: 40,
  GAME_COMPLETED: 60,
  FRIEND_INVITED: 20,
  FRIEND_ACCEPTED: 10,
  FEED_POST_CREATED: 5,
  FIRST_BOOKING: 100,
  FIRST_GAME: 100,
} as const;

export type KarmaAction = keyof typeof KARMA_ACTIONS;

export const BADGE_THRESHOLDS = {
  rookie: 0,
  player: 200,
  champion: 500,
  legend: 1500,
  mvp: 5000,
} as const;

export type BadgeLevel = keyof typeof BADGE_THRESHOLDS;

export const BADGE_LABELS: Record<BadgeLevel, string> = {
  rookie: 'Rookie',
  player: 'Player',
  champion: 'Champion',
  legend: 'Legend',
  mvp: 'MVP',
};

export const BADGE_COLORS: Record<BadgeLevel, string> = {
  rookie: '#8E8E93',
  player: '#10B981',
  champion: '#F59E0B',
  legend: '#8B5CF6',
  mvp: '#EF4444',
};

export function getBadgeForPoints(totalPoints: number): BadgeLevel {
  if (totalPoints >= BADGE_THRESHOLDS.mvp) return 'mvp';
  if (totalPoints >= BADGE_THRESHOLDS.legend) return 'legend';
  if (totalPoints >= BADGE_THRESHOLDS.champion) return 'champion';
  if (totalPoints >= BADGE_THRESHOLDS.player) return 'player';
  return 'rookie';
}

export function getNextBadge(currentBadge: BadgeLevel): BadgeLevel | null {
  const levels: BadgeLevel[] = ['rookie', 'player', 'champion', 'legend', 'mvp'];
  const currentIndex = levels.indexOf(currentBadge);
  if (currentIndex === levels.length - 1) return null;
  return levels[currentIndex + 1];
}

export function getProgressToNextBadge(totalPoints: number): number {
  const currentBadge = getBadgeForPoints(totalPoints);
  const next = getNextBadge(currentBadge);
  if (!next) return 100;

  const currentThreshold = BADGE_THRESHOLDS[currentBadge];
  const nextThreshold = BADGE_THRESHOLDS[next];
  const progress = ((totalPoints - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
  return Math.min(100, Math.max(0, progress));
}
