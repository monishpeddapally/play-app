/**
 * Shared label maps for converting raw DB values to display strings.
 * Single source of truth — used across all screens.
 */

/** Cricket format display labels */
export const FORMAT_LABELS: Record<string, string> = {
  // DB stored values (snake_case / lowercase)
  t20: 'T20',
  t10: 'T10',
  t40: 'T40',
  odi: 'ODI',
  test: 'Test',
  custom: 'Custom',
  box_cricket: 'Box Cricket',
  tape_ball: 'Tape Ball',
  nets: 'Net Session',
  net_session: 'Net Session',
  one_day: 'ODI',
  friendly: 'Friendly',
  tournament: 'Tournament',
  // Display name keys (from create-game.tsx)
  'T20': 'T20',
  'T10': 'T10',
  'T40': 'T40',
  'Test': 'Test',
  'One Day': 'ODI',
  'Box Cricket': 'Box Cricket',
  'Tape Ball': 'Tape Ball',
  'Net Session': 'Net Session',
  'Custom': 'Custom',
  'Friendly': 'Friendly',
  'Net Practice': 'Net Session',
  'Tournament': 'Tournament',
};

/** Short format labels for compact badges (GameCard) */
export const FORMAT_LABELS_SHORT: Record<string, string> = {
  ...FORMAT_LABELS,
  'Box Cricket': 'Box',
  box_cricket: 'Box',
  'Net Practice': 'Nets',
  'Net Session': 'Nets',
  nets: 'Nets',
  net_session: 'Nets',
  'Tape Ball': 'Tape',
  tape_ball: 'Tape',
  'Tournament': 'Tourney',
  tournament: 'Tourney',
  'Custom': 'Custom',
  custom: 'Custom',
};

/** Get the display label for a game format */
export function formatLabel(format: string | null | undefined): string {
  if (!format) return 'Cricket';
  return FORMAT_LABELS[format] || format;
}

/** Get the short display label for a game format (for compact badges) */
export function formatLabelShort(format: string | null | undefined): string {
  if (!format) return 'Cricket';
  return FORMAT_LABELS_SHORT[format] || format;
}

/** Ball type display labels */
export const BALL_LABELS: Record<string, string> = {
  leather: 'Leather',
  tennis: 'Tennis',
  tape: 'Tape',
  cork: 'Cork',
  wind: 'Wind',
  Leather: 'Leather',
  Tennis: 'Tennis',
  Tape: 'Tape',
  Cork: 'Cork',
};

/** Ball type colors for badges */
export const BALL_COLORS: Record<string, string> = {
  leather: '#FF453A',
  tennis: '#FFD60A',
  tape: '#A0A0A0',
  cork: '#FF9F0A',
  wind: '#8E8E93',
  Leather: '#FF453A',
  Tennis: '#FFD60A',
  Tape: '#A0A0A0',
  Cork: '#FF9F0A',
};

/** Player role display labels */
export const ROLE_LABELS: Record<string, string> = {
  batsman: 'Batsman',
  batter: 'Batter',
  bowler: 'Bowler',
  all_rounder: 'All-Rounder',
  allrounder: 'All-Rounder',
  wicketkeeper: 'Wicketkeeper',
  keeper: 'Wicketkeeper',
};

/** Batting position display labels */
export const BATTING_LABELS: Record<string, string> = {
  opener: 'Opener',
  top_order: 'Top Order',
  middle_order: 'Middle Order',
  lower_order: 'Lower Order',
  tailender: 'Tail-ender',
  flexible: 'Flexible',
};

/** Bowling type display labels */
export const BOWLING_LABELS: Record<string, string> = {
  fast: 'Fast',
  medium_fast: 'Medium Fast',
  medium: 'Medium',
  off_spin: 'Off Spin',
  leg_spin: 'Leg Spin',
  left_arm_spin: 'Left Arm Spin',
  none: "Doesn't Bowl",
};

/** Fielding position display labels */
export const FIELDING_LABELS: Record<string, string> = {
  slip: 'Slips',
  close_in: 'Close-in',
  inner_ring: 'Inner Ring',
  boundary: 'Boundary',
  wicketkeeper: 'Wicketkeeper',
  flexible: 'Anywhere',
};

/** Skill level display labels */
export const SKILL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  all: 'All Levels',
};

/** Skill level colors */
export const SKILL_COLORS: Record<string, string> = {
  beginner: '#00D084',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
  all: '#8E8E93',
};

/** Generic label resolver — looks up a raw value in any label map */
export function displayLabel(value: string | null | undefined, labelMap: Record<string, string>): string {
  if (!value) return '';
  return labelMap[value] || value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
