import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Award, TrendingUp, Trophy, Star, Zap, Flame, Crown } from 'lucide-react-native';
import { useKarma } from '@/providers/KarmaProvider';
import { useUser } from '@/providers/UserProvider';
import Colors from '@/constants/colors';
import { BADGE_LABELS, BADGE_COLORS, KARMA_ACTIONS, type BadgeLevel } from '@/constants/karma';

const ACTION_LABELS: Record<string, string> = {
  BOOKING_COMPLETED: 'Booked a venue',
  GAME_JOINED: 'Joined a game',
  GAME_CREATED: 'Created a game',
  GAME_COMPLETED: 'Completed a game',
  FRIEND_INVITED: 'Invited a friend',
  FRIEND_ACCEPTED: 'Friend request accepted',
  FEED_POST_CREATED: 'Created a post',
  FIRST_BOOKING: 'First booking bonus',
  FIRST_GAME: 'First game bonus',
};

const BADGE_ICONS: Record<string, any> = {
  rookie: Star,
  player: Zap,
  champion: Flame,
  legend: Trophy,
  mvp: Crown,
};

export default function KarmaScreen() {
  const insets = useSafeAreaInsets();
  const { user, isSignedIn } = useUser();
  const {
    summary,
    history,
    leaderboard,
    isLoading,
    totalPoints,
    currentBadge,
    nextBadge,
    nextBadgeThreshold,
    progressToNextBadge,
    refreshKarma,
  } = useKarma();

  if (!isSignedIn) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Award color={Colors.light.secondaryText} size={48} />
          <Text style={styles.emptyTitle}>Sign in to track karma</Text>
          <Text style={styles.emptySubtitle}>Earn points by booking venues, joining games, and more</Text>
        </View>
      </View>
    );
  }

  const BadgeIcon = BADGE_ICONS[currentBadge] || Star;
  const badgeColor = BADGE_COLORS[currentBadge as BadgeLevel] || '#8E8E93';

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={refreshKarma} />
      }
    >
      {/* Header Card */}
      <View style={styles.heroCard}>
        <View style={[styles.badgeCircle, { backgroundColor: badgeColor + '20' }]}>
          <BadgeIcon color={badgeColor} size={36} />
        </View>
        <Text style={styles.pointsText}>{totalPoints}</Text>
        <Text style={styles.pointsLabel}>Karma Points</Text>
        <View style={[styles.badgePill, { backgroundColor: badgeColor + '20' }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>
            {BADGE_LABELS[currentBadge as BadgeLevel] || 'Rookie'}
          </Text>
        </View>

        {/* Progress to next badge */}
        {nextBadge && nextBadgeThreshold && (
          <View style={styles.progressSection}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progressToNextBadge}%`, backgroundColor: BADGE_COLORS[nextBadge] }]} />
            </View>
            <Text style={styles.progressText}>
              {Math.round(progressToNextBadge)}% to {BADGE_LABELS[nextBadge]} ({nextBadgeThreshold} pts)
            </Text>
          </View>
        )}
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        {[
          { label: 'Games', value: summary.games_played },
          { label: 'Hosted', value: summary.games_hosted },
          { label: 'Bookings', value: summary.bookings_made },
          { label: 'Invited', value: summary.friends_invited },
        ].map((stat, i) => (
          <View key={i} style={styles.statCard}>
            <Text style={styles.statValue}>{stat.value || 0}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* Recent Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {history.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={styles.emptySectionText}>No karma activity yet. Start playing!</Text>
          </View>
        ) : (
          history.slice(0, 10).map((item: any) => (
            <View key={item.id} style={styles.historyItem}>
              <View style={styles.historyDot} />
              <View style={styles.historyInfo}>
                <Text style={styles.historyAction}>
                  {ACTION_LABELS[item.action] || item.action}
                </Text>
                <Text style={styles.historyDate}>
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.historyPoints}>+{item.points}</Text>
            </View>
          ))
        )}
      </View>

      {/* Leaderboard */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Leaderboard</Text>
          <TrendingUp color={Colors.light.primary} size={20} />
        </View>
        {leaderboard.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={styles.emptySectionText}>Leaderboard is empty</Text>
          </View>
        ) : (
          leaderboard.slice(0, 10).map((entry: any) => {
            const isMe = entry.userId === user?.id;
            const EntryBadgeIcon = BADGE_ICONS[entry.currentBadge] || Star;
            const entryColor = BADGE_COLORS[entry.currentBadge as BadgeLevel] || '#8E8E93';

            return (
              <Pressable
                key={entry.userId}
                style={[styles.leaderboardRow, isMe && styles.leaderboardRowMe]}
                onPress={() => router.push(`/player/${entry.userId}` as any)}
              >
                <Text style={[styles.rankText, entry.rank <= 3 && styles.rankTop]}>
                  #{entry.rank}
                </Text>
                <View style={[styles.miniAvatar, { backgroundColor: entryColor + '20' }]}>
                  <EntryBadgeIcon color={entryColor} size={16} />
                </View>
                <View style={styles.leaderboardInfo}>
                  <Text style={styles.leaderboardName}>
                    {entry.userName}{isMe ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.leaderboardBadge}>
                    {BADGE_LABELS[entry.currentBadge as BadgeLevel] || 'Rookie'}
                  </Text>
                </View>
                <Text style={styles.leaderboardPoints}>{entry.totalPoints} pts</Text>
              </Pressable>
            );
          })
        )}
      </View>

      {/* How to Earn */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>How to Earn</Text>
        {Object.entries(KARMA_ACTIONS).map(([action, points]) => (
          <View key={action} style={styles.earnRow}>
            <Text style={styles.earnAction}>{ACTION_LABELS[action] || action}</Text>
            <Text style={styles.earnPoints}>+{points}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  heroCard: {
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  badgeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  pointsText: {
    fontSize: 40,
    fontWeight: '800',
    color: Colors.light.text,
  },
  pointsLabel: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  badgePill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 12,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  progressSection: {
    width: '100%',
    marginTop: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.light.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginTop: 6,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.text,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.light.secondaryText,
    marginTop: 4,
    fontWeight: '500',
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.primary,
  },
  historyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  historyAction: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.light.text,
  },
  historyDate: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  historyPoints: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  leaderboardRowMe: {
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  rankText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
    width: 32,
  },
  rankTop: {
    color: Colors.light.primary,
    fontWeight: '800',
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaderboardInfo: {
    flex: 1,
    marginLeft: 10,
  },
  leaderboardName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  leaderboardBadge: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginTop: 1,
  },
  leaderboardPoints: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  earnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  earnAction: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: '500',
  },
  earnPoints: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  emptySection: {
    padding: 20,
    alignItems: 'center',
  },
  emptySectionText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
});
