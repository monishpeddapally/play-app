// ============ CRICKET GAME ============

export type CricketFormat = 
  | 'T20' | 'T10' | 'Box Cricket' | 'Tape Ball' | 'Net Session' | 'Custom'
  // Legacy values kept for backward compatibility with existing DB records
  | 'Test' | 'One Day' | 'T40' | 'Friendly' | 'Net Practice' | 'Tournament';

export type BallType = 'Leather' | 'Tennis' | 'Tape' | 'Cork';

export interface Game {
  id: string;
  creator_id: string;
  venue_id: string | null;
  venue_name?: string;
  venue_address?: string;
  venue_location?: string;
  venue_image?: string | null;
  sport: string;
  format?: CricketFormat;
  custom_overs?: number;
  players_per_side?: number;
  ball_type?: BallType;
  date: string;
  start_time: string;
  end_time: string;
  max_players: number;
  current_players: number;
  spots_total?: number;
  spots_filled?: number;
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  price_per_player: number | null;
  status: 'open' | 'full' | 'cancelled' | 'completed';
  description: string | null;
  notes?: string | null;
  equipment_provided?: string[];
  equipment_required?: boolean;
  // When true, join requests auto-approve — player joins the squad
  // immediately without waiting for host approval. Defaults to false.
  auto_approve?: boolean;
  creator_name?: string;
  creator_avatar_id?: AvatarId;
  created_at?: string;
}

export interface GameParticipant {
  id: string;
  game_id: string;
  user_id: string;
  user_name?: string;
  joined_at: string;
  status: 'joined' | 'cancelled';
}

export interface GameRequest {
  id: string;
  game_id: string;
  user_id: string;
  status: 'pending' | 'approved' | 'rejected';
  message?: string;
  created_at: string;
  updated_at?: string;
  // Joined user data
  user?: UserProfile;
}

export interface GameFilter {
  format?: CricketFormat;
  date?: string;
  skillLevel?: string;
  status?: string;
}

// ============ PLAYER / USER ============

export type BattingPosition = 'Opener' | 'Top Order' | 'Middle Order' | 'Lower Order' | 'Flexible';
export type BowlingType = 'Fast' | 'Medium Fast' | 'Medium' | 'Off Spin' | 'Leg Spin' | 'Left Arm Spin' | "Don't Bowl";
export type FieldingPosition = 'Wicket Keeper' | 'Slip' | 'Close Catching' | 'Inner Ring' | 'Boundary' | 'Flexible';
export type PrimaryRole = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket Keeper';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional';

export type AvatarId = 'rohit' | 'kohli' | 'dhoni' | 'pant' | 'bumrah' | 'jadeja' | 'surya' | 'hardik';

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  bio?: string;
  avatar_id?: AvatarId;
  primary_role?: PrimaryRole;
  batting_position?: BattingPosition;
  bowling_type?: BowlingType;
  fielding_position?: FieldingPosition;
  skill_level?: SkillLevel;
  reliability_score?: number;
  games_played?: number;
  onboarding_completed?: boolean;
  created_at?: string;
}

export interface PlayerRating {
  id: string;
  game_id: string;
  rater_id: string;
  rated_user_id: string;
  batting_rating: number;
  bowling_rating: number;
  fielding_rating: number;
  sportsmanship_rating: number;
  created_at: string;
}

export interface ReliabilityEvent {
  id: string;
  user_id: string;
  game_id: string;
  event_type: 'joined' | 'left' | 'no_show' | 'completed';
  penalty_applied: boolean;
  created_at: string;
}

// ============ FRIENDS ============

export type FriendshipStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at?: string;
  requester?: UserProfile;
  addressee?: UserProfile;
}

export interface FriendRequest {
  id: string;
  user: UserProfile;
  status: FriendshipStatus;
  created_at: string;
}

// ============ VENUES (legacy) ============

export interface Venue {
  id: string;
  name: string;
  location: string;
  image?: string;
}
