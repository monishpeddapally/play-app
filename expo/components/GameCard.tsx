import { TouchableOpacity, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MapPin, Clock, Users, TrendingUp } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { Game } from '@/types';
import { getSportEmoji, getSportColor, getLevelColor, getXpRewardForGame } from '@/utils/gamification';
import { KARMA_ACTIONS } from '@/constants/karma';
import { toLocalDateString } from '@/lib/date-utils';

interface Props {
  game: Game;
  isJoined: boolean;
  isCreator: boolean;
  onPress: () => void;
  onAction: () => void;
  isPending?: boolean;
  showXpReward?: boolean;
  userId?: string;
}

export default function GameCard({
  game,
  isJoined,
  isCreator,
  onPress,
  onAction,
  isPending = false,
  showXpReward = false,
  userId,
}: Props) {
  const spotsLeft = game.max_players - game.current_players;
  const isFull = spotsLeft <= 0;
  const sportColor = getSportColor(game.sport);
  const xpReward = getXpRewardForGame(game, userId);

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={onPress}>
      {/* Header row with sport + XP reward */}
      <View style={styles.cardHeader}>
        <View style={[styles.sportIconContainer, { backgroundColor: sportColor + '18' }]}>
          <Text style={styles.sportIcon}>{getSportEmoji(game.sport)}</Text>
        </View>
        <View style={styles.cardHeaderText}>
          <Text style={styles.sportName}>{game.sport}</Text>
          <View style={[styles.levelBadge, { borderColor: getLevelColor(game.skill_level) }]}>
            <TrendingUp color={getLevelColor(game.skill_level)} size={10} />
            <Text style={[styles.levelText, { color: getLevelColor(game.skill_level) }]}>
              {game.skill_level.charAt(0).toUpperCase() + game.skill_level.slice(1)}
            </Text>
          </View>
        </View>
        <View style={styles.headerBadges}>
          {isCreator && (
            <View style={styles.creatorBadge}>
              <Text style={styles.creatorBadgeText}>Host</Text>
            </View>
          )}
          {showXpReward && (
            <View style={styles.xpBadge}>
              <Text style={styles.xpBadgeText}>+{xpReward} XP</Text>
            </View>
          )}
        </View>
      </View>

      {/* Venue */}
      <View style={styles.venueInfo}>
        <MapPin color={Colors.light.secondaryText} size={14} />
        <View style={styles.venueTextContainer}>
          <Text style={styles.venueName} numberOfLines={1}>{game.venue_name || 'Venue'}</Text>
          <Text style={styles.venueLocation} numberOfLines={1}>{game.venue_location || ''}</Text>
        </View>
      </View>

      {/* Time */}
      <View style={styles.timeInfo}>
        <Clock color={Colors.light.secondaryText} size={14} />
        <Text style={styles.timeText}>
          {formatDate(game.date)} · {game.start_time} - {game.end_time}
        </Text>
      </View>

      {/* Players */}
      <View style={styles.playersInfo}>
        <Users color={Colors.light.primary} size={14} />
        <Text style={styles.playersText}>
          {game.current_players}/{game.max_players} players
        </Text>
        <View style={[styles.spotsLeft, isFull && styles.spotsLeftFull]}>
          <Text style={[styles.spotsLeftText, isFull && styles.spotsLeftTextFull]}>
            {isFull ? 'Full' : `${spotsLeft} left`}
          </Text>
        </View>
      </View>

      {/* Footer: organizer + join button */}
      <View style={styles.cardFooter}>
        <View style={styles.organizerInfo}>
          <View style={[styles.organizerAvatar, { backgroundColor: sportColor }]}>
            <Text style={styles.organizerInitial}>
              {(game.creator_name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.organizerName} numberOfLines={1}>{game.creator_name || 'Unknown'}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.joinButton,
            isJoined && styles.joinButtonJoined,
            isFull && !isJoined && styles.joinButtonDisabled,
          ]}
          onPress={onAction}
          disabled={(isFull && !isJoined) || isPending}
        >
          {isPending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <View style={styles.joinButtonContent}>
              <Text style={styles.joinButtonText}>
                {isJoined
                  ? (isCreator ? 'Cancel' : 'Leave')
                  : game.price_per_player
                    ? `Join · $${game.price_per_player}`
                    : 'Join Free'}
              </Text>
              {!isJoined && showXpReward && (
                <Text style={styles.joinXpText}>+{KARMA_ACTIONS.GAME_JOINED} XP</Text>
              )}
            </View>
          )}
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sportIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sportIcon: {
    fontSize: 22,
  },
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  sportName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    marginTop: 2,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerBadges: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 4,
  },
  creatorBadge: {
    backgroundColor: '#E8F9F3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  creatorBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  xpBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  xpBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF9800',
  },
  venueInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  venueTextContainer: {
    flex: 1,
  },
  venueName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueLocation: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginTop: 1,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  timeText: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    fontWeight: '500',
  },
  playersInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  playersText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  spotsLeft: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  spotsLeftFull: {
    backgroundColor: '#FFEBEE',
  },
  spotsLeftText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF9500',
  },
  spotsLeftTextFull: {
    color: '#FF3B30',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.background,
    paddingTop: 12,
  },
  organizerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  organizerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  organizerInitial: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  organizerName: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    flex: 1,
  },
  joinButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 90,
    alignItems: 'center',
  },
  joinButtonJoined: {
    backgroundColor: '#FF3B30',
  },
  joinButtonDisabled: {
    backgroundColor: Colors.light.border,
  },
  joinButtonContent: {
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  joinXpText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
});
