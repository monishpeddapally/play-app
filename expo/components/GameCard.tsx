import { TouchableOpacity, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MapPin, Clock, Users } from 'lucide-react-native';
import { Game } from '@/types';
import { toLocalDateString } from '@/lib/date-utils';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
  yellow: '#FFD60A',
};

const LEVEL_COLORS: Record<string, string> = {
  beginner: '#34C759',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
};

const FORMAT_LABELS: Record<string, string> = {
  'Test': 'Test',
  'One Day': 'ODI',
  'T40': 'T40',
  'T20': 'T20',
  'T10': 'T10',
  'Box Cricket': 'Box',
  'Friendly': 'Friendly',
  'Net Practice': 'Nets',
  'Tournament': 'Tourney',
  // lowercase keys from DB
  't20': 'T20',
  't10': 'T10',
  'odi': 'ODI',
  'test': 'Test',
  'custom': 'Custom',
  'box_cricket': 'Box',
  'tape_ball': 'Tape Ball',
  'nets': 'Nets',
};

const BALL_COLORS: Record<string, string> = {
  'Leather': DARK.red,
  'leather': DARK.red,
  'Tennis': DARK.yellow,
  'tennis': DARK.yellow,
  'Tape': '#A0A0A0',
  'tape': '#A0A0A0',
  'Cork': DARK.orange,
  'cork': DARK.orange,
};

const BALL_LABELS: Record<string, string> = {
  'Leather': 'Leather',
  'leather': 'Leather',
  'Tennis': 'Tennis',
  'tennis': 'Tennis',
  'Tape': 'Tape',
  'tape': 'Tape',
  'Cork': 'Cork',
  'cork': 'Cork',
  'wind': 'Wind',
};

interface Props {
  game: Game;
  isJoined: boolean;
  isCreator: boolean;
  onPress: () => void;
  onAction?: () => void;
  isPending?: boolean;
}

export default function GameCard({
  game,
  isJoined,
  isCreator,
  onPress,
  onAction,
  isPending = false,
}: Props) {
  const spotsLeft = game.max_players - game.current_players;
  const isFull = spotsLeft <= 0;
  const levelColor = LEVEL_COLORS[game.skill_level] || DARK.secondaryText;

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatLabel = game.format ? (FORMAT_LABELS[game.format] || game.format) : 'Cricket';
  const ballColor = game.ball_type ? (BALL_COLORS[game.ball_type] || DARK.secondaryText) : null;
  const ballLabel = game.ball_type ? (BALL_LABELS[game.ball_type] || game.ball_type) : null;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={onPress}>
      {/* Header row: sport name + tag chips */}
      <View style={styles.cardHeader}>
        <View style={styles.sportLabel}>
          <Text style={styles.sportEmoji}>🏏</Text>
          <Text style={styles.sportName}>Cricket</Text>
        </View>
        <View style={styles.tagRow}>
          {game.format && (
            <View style={styles.formatTag}>
              <Text style={styles.formatTagText}>{formatLabel}</Text>
            </View>
          )}
          {ballLabel && (
            <View style={styles.ballTag}>
              <View style={[styles.ballDot, { backgroundColor: ballColor || DARK.secondaryText }]} />
              <Text style={styles.ballTagText}>{ballLabel}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Venue */}
      <View style={styles.infoRow}>
        <MapPin color={DARK.secondaryText} size={14} />
        <Text style={styles.infoText} numberOfLines={1}>
          {game.venue_name || 'Venue TBD'}
        </Text>
      </View>

      {/* Time */}
      <View style={styles.infoRow}>
        <Clock color={DARK.secondaryText} size={14} />
        <Text style={styles.infoText}>
          {formatDate(game.date)} · {game.start_time}
        </Text>
      </View>

      {/* Players progress row */}
      <View style={styles.playersRow}>
        <Users color={DARK.green} size={14} />
        <Text style={styles.playersText}>
          {game.current_players}/{game.max_players} joined
        </Text>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.min((game.current_players / game.max_players) * 100, 100)}%`,
                backgroundColor: isFull ? DARK.orange : DARK.green,
              },
            ]}
          />
        </View>
        <View style={[styles.levelBadge, { borderColor: levelColor }]}>
          <Text style={[styles.levelText, { color: levelColor }]}>
            {game.skill_level === 'all' ? 'All Levels' : game.skill_level.charAt(0).toUpperCase() + game.skill_level.slice(1)}
          </Text>
        </View>
      </View>

      {/* Footer: host + spots / price */}
      <View style={styles.cardFooter}>
        <View style={styles.hostInfo}>
          <View style={styles.hostAvatar}>
            <Text style={styles.hostInitial}>
              {(game.creator_name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.hostName} numberOfLines={1}>
            {game.creator_name || 'Unknown'}
          </Text>
        </View>
        <View style={styles.footerRight}>
          <Text style={styles.priceText}>Free</Text>
          <Text style={[styles.spotsText, isFull && { color: DARK.red }]}>
            {isFull ? 'Full' : `${spotsLeft} spots left`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sportLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sportEmoji: {
    fontSize: 18,
  },
  sportName: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK.green,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  formatTag: {
    backgroundColor: DARK.green + '22',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  formatTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.green,
  },
  ballTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: DARK.bg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ballDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ballTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: DARK.text,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500',
    flex: 1,
  },
  playersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  playersText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.green,
  },
  progressBarBg: {
    flex: 1,
    height: 5,
    backgroundColor: DARK.cardBorder,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  levelBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
    paddingTop: 12,
    marginTop: 4,
  },
  hostInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  hostAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostInitial: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  hostName: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500',
    flex: 1,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.green,
  },
  spotsText: {
    fontSize: 12,
    fontWeight: '600',
    color: DARK.orange,
  },
});
