// Reddit-style cricket username generator.
//
// Produces handles like `SwingKing42`, `YorkerWizard7`, `CoverDriveRaj`.
// Single token (no spaces) so it works everywhere a username is shown —
// headers, leaderboards, chat — without wrapping.
//
// Deterministic mode: pass a stable seed (e.g. the Supabase auth id) to
// always get the same handle for the same user across devices.

const ADJECTIVES = [
  'Swing', 'Spin', 'Googly', 'Yorker', 'Bouncer', 'Doosra', 'Flipper',
  'Seam', 'Reverse', 'Cover', 'Square', 'Straight', 'Fine', 'Deep',
  'Silly', 'Midwicket', 'Gully', 'Slip', 'Backfoot', 'Frontfoot',
  'Pinch', 'Leg', 'Off', 'Powerplay', 'Maiden', 'Death',
  'Golden', 'Silver', 'Red', 'Pink', 'White', 'Floodlit',
  'Sixer', 'Fourer', 'Century', 'HalfCenturion', 'Hat', 'Googler',
  'Dashing', 'Steady', 'Clutch', 'Rising', 'Veteran', 'Rookie',
];

const NOUNS = [
  'Batter', 'Bowler', 'Keeper', 'Fielder', 'Allrounder', 'Captain',
  'Striker', 'Opener', 'Finisher', 'Pinchhitter', 'Nightwatchman',
  'King', 'Wizard', 'Master', 'Ace', 'Legend', 'Star', 'Champ',
  'Pundit', 'Maestro', 'Hero', 'Ninja', 'Tiger', 'Lion', 'Falcon',
  'Panther', 'Cobra', 'Shark', 'Eagle', 'Phoenix',
  'Thunder', 'Storm', 'Blaze', 'Rocket', 'Bullet', 'Laser',
  'Hurricane', 'Cyclone', 'Monsoon', 'Hailstorm',
  'Willow', 'Leather', 'Stump', 'Bail', 'Crease', 'Pitch',
];

// Small, fast, deterministic string hash (djb2-ish). Returns an unsigned 32-bit int.
function hashString(s: string): number {
  let h = 5381 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h = (((h << 5) + h) + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export interface UsernameOptions {
  seed?: string;          // deterministic if provided
  includeNumber?: boolean; // default true
}

export function generateCricketUsername(opts: UsernameOptions = {}): string {
  const { seed, includeNumber = true } = opts;

  let a: number, b: number, n: number;
  if (seed) {
    const h = hashString(seed);
    a = h % ADJECTIVES.length;
    b = Math.floor(h / ADJECTIVES.length) % NOUNS.length;
    n = Math.floor(h / (ADJECTIVES.length * NOUNS.length)) % 100;
  } else {
    a = Math.floor(Math.random() * ADJECTIVES.length);
    b = Math.floor(Math.random() * NOUNS.length);
    n = Math.floor(Math.random() * 100);
  }

  const base = `${ADJECTIVES[a]}${NOUNS[b]}`;
  return includeNumber ? `${base}${n}` : base;
}
