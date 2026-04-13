import { TouchableOpacity, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MapPin, Clock, Users, TrendingUp } from 'lucide-react-native';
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
};

const LEVEL_COLORS: Record<string, string> = {
  beginner: '#34C759',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
};

const FORMAT_LABELS: Record<string, string> = {
  'Test': 'Test Match',
  'One Day': 'One Day',
  'T40': 'T40',
  'T20': 'T20',
  'T10': 'T10',
  'Box Cricket': 'Box Cricket',
  'Friendly': 'Friendly',
  'Net Practice': 'Net Practice',
  'Tournament': 'Tournament',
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
  const oversLabel = game.custom_overs ? `${game.custom_overs} overs` : null;
  const playersPerSideLabel = game.players_per_side ? `${game.players_per_side}v${game.players_per_side}` : null;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={onPress}>
      {/* Header: format + badges */}
      <View style={styles.cardHeader}>
        <View style={styles.formatBadge}>
          <Text style={styles.formatEmoji}>🏏</Text>
        </View>
        <View style={styles.cardHeaderText}>
          <Text style={styles.formatName}>{formatLabel}</Text>
          <View style={styles.metaRow}>
            {oversLabel && <Text style={styles.metaText}>{oversLabel}</Text>}
            {oversLabel && playersPerSideLabel && <Text style={styles.metaDot}>·</Text>}
            {playersPerSideLabel && <Text style={styles.metaText}>{playersPerSideLabel}</Text>}
            {game.ball_type && (
              <>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaText}>{game.ball_type}</Text>
              </>
            )}
          </View>
        </View>
        <View style={styles.headerBadges}>
          {isCreator && (
            <View style={styles.creatorBadge}>
              <Text style={styles.creatorBadgeText}>Host</Text>
            </View>
          )}
          <View style={[styles.levelBadge, { borderColor: levelColor }]}>
            <TrendingUp color={levelColor} size={10} />
            <Text style={[styles.levelText, { color: levelColor }]}>
              {game.skill_level.charAt(0).toUpperCase() + game.skill_level.slice(1)}
            </Text>
          </View>
        </View>
      </View>

      {/* Venue */}
      <View style={styles.infoRow}>
        <MapPin color={DARK.secondaryText} size={14} />
        <Text style={styles.infoText} numberOfLines={1}>
          {game.venue_name || 'Venue TBD'}
          {game.venue_address ? ` · ${game.venue_address}` : ''}
        </Text>
      </View>

      {/* Time */}
      <View style={styles.infoRow}>
        <Clock color={DARK.secondaryText} size={14} />
        <Text style={styles.infoText}>
          {formatDate(game.date)} · {game.start_time} - {game.end_time}
        </Text>
      </View>

      {/* Players */}
      <View style={styles.infoRow}>
        <Users color={DARK.green} size={14} />
        <Text style={[styles.infoText, { color: DARK.green }]}>
          {game.current_players}/{game.max_players} players
        </Text>
        <View style={[styles.spotsBadge, isFull && styles.spotsBadgeFull]}>
          <Text style={[styles.spotsText, isFull && styles.spotsTextFull]}>
            {isFull ? 'Full' : `${spotsLeft} spots left`}
          </Text>
        </View>
      </View>

      {/* Footer: host + action */}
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
        {onAction && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              isJoined && styles.actionButtonJoined,
              isFull && !isJoined && styles.actionButtonDisabled,
            ]}
            onPress={onAction}
            disabled={(isFull && !isJoined) || isPending}
          >
            {isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>
                {isJoined
                  ? (isCreator ? 'Cancel' : 'Leave')
                  : 'Request to Join'}
              </Text>
            )}
          </TouchableOpacity>
        )}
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
    marginBottom: 14,
  },
  formatBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: DARK.green + '18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formatEmoji: {
    fontSize: 22,
  },
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  formatName: {
    fontSize: 17,
    fontWeight: '700',
    color: DARK.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    color: DARK.secondaryText,
    fontWeight: '500',
  },
  metaDot: {
    fontSize: 12,
    color: DARK.secondaryText,
    marginHorizontal: 4,
  },
  headerBadges: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 4,
  },
  creatorBadge: {
    backgroundColor: DARK.green + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  creatorBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.green,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '600',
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
  spotsBadge: {
    backgroundColor: DARK.orange + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  spotsBadgeFull: {
    backgroundColor: DARK.red + '20',
  },
  spotsText: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.orange,
  },
  spotsTextFull: {
    color: DARK.red,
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
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostInitial: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  hostName: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500',
    flex: 1,
  },
  actionButton: {
    backgroundColor: DARK.green,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  actionButtonJoined: {
    backgroundColor: DARK.red,
  },
  actionButtonDisabled: {
    backgroundColor: DARK.cardBorder,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
