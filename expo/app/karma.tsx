import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Flame,
  Zap,
  Trophy,
  Star,
  Crown,
  Target,
  TrendingUp,
  Lock,
  Check,
  ChevronRight,
  Eye,
  CalendarCheck,
  Users,
  PlusCircle,
  UserPlus,
  Shield,
  Award,
} from 'lucide-react-native';
import { useKarma } from '@/providers/KarmaProvider';
import { useUser } from '@/providers/UserProvider';
import { useStreak } from '@/providers/StreakProvider';
import ProgressRing from '@/components/ProgressRing';
import {
  getLeagueForXP,
  getNextLeague,
  getLeagueProgress,
  TIER_COLORS,
  TIER_BG,
  type Achievement,
} from '@/constants/gamification';
import { BADGE_LABELS, BADGE_COLORS, type BadgeLevel } from '@/constants/karma';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CHALLENGE_ICONS: Record<string, any> = {
  'eye': Eye,
  'calendar-check': CalendarCheck,
  'users': Users,
  'plus-circle': PlusCircle,
  'user-plus': UserPlus,
};

const ACHIEVEMENT_ICONS: Record<string, any> = {
  'zap': Zap,
  'target': Target,
  'award': Award,
  'crown': Crown,
  'flag': Shield,
  'star': Star,
  'trophy': Trophy,
  'calendar': CalendarCheck,
  'calendar-check': CalendarCheck,
  'users': Users,
  'globe': TrendingUp,
  'flame': Flame,
  'trending-up': TrendingUp,
};

export default function KarmaScreen() {
  const insets = useSafeAreaInsets();
  const { user, isSignedIn } = useUser();
  const {
    totalPoints,
    currentBadge,
    leaderboard,
    isLoading,
    refreshKarma,
    history,
  } = useKarma();
  const {
    streak,
    todayChallenges,
    completedChallengesCount,
    totalChallenges,
    achievementsList,
    unlockedCount,
    totalAchievements,
  } = useStreak();

  const streakPulse = useRef(new Animated.Value(1)).current;
  const headerScale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.spring(headerScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 10,
      stiffness: 150,
    }).start();

    if (streak.currentStreak > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(streakPulse, {
            toValue: 1.08,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(streakPulse, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [streak.currentStreak]);

  if (!isSignedIn) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Zap color="#8E8E93" size={48} />
          <Text style={styles.emptyTitle}>Sign in to track your progress</Text>
          <Text style={styles.emptySubtitle}>Earn XP, maintain streaks, and compete</Text>
        </View>
      </View>
    );
  }

  const league = getLeagueForXP(totalPoints);
  const nextLeague = getNextLeague(totalPoints);
  const leagueProgress = getLeagueProgress(totalPoints);
  const challengeProgress = (completedChallengesCount / totalChallenges) * 100;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={refreshKarma} />
      }
    >
      {/* XP Hero Section */}
      <Animated.View style={[styles.heroSection, { transform: [{ scale: headerScale }] }]}>
        <View style={styles.heroGradient}>
          <ProgressRing
            progress={leagueProgress}
            size={130}
            strokeWidth={10}
            color={league.color}
            bgColor="rgba(255,255,255,0.15)"
          >
            <Text style={styles.heroXP}>{totalPoints}</Text>
            <Text style={styles.heroXPLabel}>XP</Text>
          </ProgressRing>

          <View style={styles.heroBadgeRow}>
            <View style={[styles.leaguePill, { backgroundColor: league.color + '30' }]}>
              <Trophy color={league.color} size={14} />
              <Text style={[styles.leaguePillText, { color: league.color }]}>{league.name} League</Text>
            </View>
          </View>

          {nextLeague && (
            <Text style={styles.heroProgress}>
              {nextLeague.minXP - totalPoints} XP to {nextLeague.name}
            </Text>
          )}
        </View>
      </Animated.View>

      {/* Streak Card */}
      <Animated.View style={[styles.streakCard, { transform: [{ scale: streakPulse }] }]}>
        <View style={styles.streakLeft}>
          <View style={styles.streakFireContainer}>
            <Flame
              color={streak.currentStreak > 0 ? '#FF6B35' : '#8E8E93'}
              size={32}
              fill={streak.currentStreak > 0 ? '#FF6B35' : 'none'}
            />
          </View>
          <View>
            <Text style={styles.streakCount}>{streak.currentStreak}</Text>
            <Text style={styles.streakLabel}>day streak</Text>
          </View>
        </View>
        <View style={styles.streakRight}>
          <View style={styles.streakStat}>
            <Text style={styles.streakStatValue}>{streak.longestStreak}</Text>
            <Text style={styles.streakStatLabel}>Best</Text>
          </View>
          <View style={styles.streakDivider} />
          <View style={styles.streakStat}>
            <Text style={styles.streakStatValue}>{streak.totalActiveDays}</Text>
            <Text style={styles.streakStatLabel}>Total</Text>
          </View>
          <View style={styles.streakDivider} />
          <View style={styles.streakStat}>
            <Text style={styles.streakStatValue}>{streak.streakFreezes}</Text>
            <Text style={styles.streakStatLabel}>Freezes</Text>
          </View>
        </View>
      </Animated.View>

      {/* Daily Challenges */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Daily Quests</Text>
            <Text style={styles.sectionSubtitle}>
              {completedChallengesCount}/{totalChallenges} completed
            </Text>
          </View>
          <ProgressRing
            progress={challengeProgress}
            size={44}
            strokeWidth={4}
            color="#FFD700"
            bgColor="rgba(255, 215, 0, 0.15)"
          >
            <Text style={styles.miniProgress}>{completedChallengesCount}</Text>
          </ProgressRing>
        </View>

        {todayChallenges.map((challenge) => {
          const IconComp = CHALLENGE_ICONS[challenge.icon] || Target;
          return (
            <View
              key={challenge.id}
              style={[
                styles.challengeCard,
                challenge.isComplete && styles.challengeCardComplete,
              ]}
            >
              <View style={[
                styles.challengeIcon,
                challenge.isComplete && styles.challengeIconComplete,
              ]}>
                {challenge.isComplete ? (
                  <Check color="#FFFFFF" size={18} />
                ) : (
                  <IconComp color="#FFD700" size={18} />
                )}
              </View>
              <View style={styles.challengeInfo}>
                <Text style={[
                  styles.challengeTitle,
                  challenge.isComplete && styles.challengeTitleComplete,
                ]}>
                  {challenge.title}
                </Text>
                <Text style={styles.challengeDesc}>{challenge.description}</Text>
              </View>
              <View style={[
                styles.xpBadge,
                challenge.isComplete && styles.xpBadgeComplete,
              ]}>
                <Zap color={challenge.isComplete ? '#FFFFFF' : '#FFD700'} size={12} />
                <Text style={[
                  styles.xpBadgeText,
                  challenge.isComplete && styles.xpBadgeTextComplete,
                ]}>
                  +{challenge.xpReward}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Achievements */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Achievements</Text>
            <Text style={styles.sectionSubtitle}>
              {unlockedCount}/{totalAchievements} unlocked
            </Text>
          </View>
          <View style={styles.achievementCounter}>
            <Star color="#FFD700" size={16} fill="#FFD700" />
            <Text style={styles.achievementCountText}>{unlockedCount}</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.achievementsRow}
        >
          {achievementsList.slice(0, 10).map((achievement) => {
            const IconComp = ACHIEVEMENT_ICONS[achievement.icon] || Star;
            const tierColor = TIER_COLORS[achievement.tier];
            const tierBg = TIER_BG[achievement.tier];
            return (
              <View
                key={achievement.id}
                style={[
                  styles.achievementCard,
                  { borderColor: achievement.unlocked ? tierColor : '#E5E5EA' },
                ]}
              >
                <View style={[
                  styles.achievementIconWrap,
                  {
                    backgroundColor: achievement.unlocked ? tierBg : '#F2F2F7',
                  },
                ]}>
                  {achievement.unlocked ? (
                    <IconComp color={tierColor} size={22} />
                  ) : (
                    <Lock color="#C7C7CC" size={18} />
                  )}
                </View>
                <Text
                  style={[
                    styles.achievementTitle,
                    !achievement.unlocked && styles.achievementTitleLocked,
                  ]}
                  numberOfLines={1}
                >
                  {achievement.title}
                </Text>
                <Text style={styles.achievementXP}>+{achievement.xpReward} XP</Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Leaderboard */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Leaderboard</Text>
            <Text style={styles.sectionSubtitle}>{league.name} League</Text>
          </View>
          <TrendingUp color={league.color} size={20} />
        </View>

        {leaderboard.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={styles.emptySectionText}>No players yet</Text>
          </View>
        ) : (
          leaderboard.slice(0, 10).map((entry: any) => {
            const isMe = entry.userId === user?.id;
            const rankColors = ['#FFD700', '#C0C0C0', '#CD7F32'];

            return (
              <Pressable
                key={entry.userId}
                style={[styles.leaderboardRow, isMe && styles.leaderboardRowMe]}
                onPress={() => router.push(`/player/${entry.userId}` as any)}
              >
                <View style={[
                  styles.rankBadge,
                  entry.rank <= 3 && {
                    backgroundColor: rankColors[entry.rank - 1] + '20',
                  },
                ]}>
                  <Text style={[
                    styles.rankText,
                    entry.rank <= 3 && { color: rankColors[entry.rank - 1] },
                  ]}>
                    {entry.rank}
                  </Text>
                </View>

                <View style={styles.leaderboardInfo}>
                  <Text style={[styles.leaderboardName, isMe && styles.leaderboardNameMe]}>
                    {entry.userName}{isMe ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.leaderboardBadge}>
                    {BADGE_LABELS[entry.currentBadge as BadgeLevel] || 'Rookie'}
                  </Text>
                </View>

                <View style={styles.leaderboardXP}>
                  <Zap color="#FFD700" size={14} fill="#FFD700" />
                  <Text style={styles.leaderboardPoints}>{entry.totalPoints}</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      {/* Recent XP Gains */}
      {history.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent XP</Text>
          {history.slice(0, 5).map((item: any) => (
            <View key={item.id} style={styles.historyRow}>
              <View style={styles.historyIconWrap}>
                <Zap color="#FFD700" size={14} />
              </View>
              <View style={styles.historyInfo}>
                <Text style={styles.historyAction}>
                  {getActionLabel(item.action)}
                </Text>
                <Text style={styles.historyDate}>
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.historyXP}>+{item.points}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={{ height: 120 }} />
    </ScrollView>
  );
}

function getActionLabel(action: string): string {
  const labels: Record<string, string> = {
    BOOKING_COMPLETED: 'Booked a venue',
    GAME_JOINED: 'Joined a game',
    GAME_CREATED: 'Created a game',
    GAME_COMPLETED: 'Completed a game',
    FRIEND_INVITED: 'Invited a friend',
    FRIEND_ACCEPTED: 'Friend accepted',
    FEED_POST_CREATED: 'Created a post',
    FIRST_BOOKING: 'First booking bonus',
    FIRST_GAME: 'First game bonus',
  };
  return labels[action] || action;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F1419',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 120,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  heroSection: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 16,
  },
  heroGradient: {
    backgroundColor: '#1A2028',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.15)',
  },
  heroXP: {
    fontSize: 34,
    fontWeight: '900' as const,
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  heroXPLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#8E8E93',
    marginTop: -2,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  leaguePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  leaguePillText: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  heroProgress: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 10,
    fontWeight: '500' as const,
  },

  streakCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#1A2028',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.2)',
  },
  streakLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  streakFireContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 107, 53, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakCount: {
    fontSize: 28,
    fontWeight: '900' as const,
    color: '#FF6B35',
  },
  streakLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500' as const,
    marginTop: -2,
  },
  streakRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  streakStat: {
    alignItems: 'center',
  },
  streakStatValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  streakStatLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
  streakDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: '#FFFFFF',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },

  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2028',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  challengeCardComplete: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  challengeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  challengeIconComplete: {
    backgroundColor: '#10B981',
  },
  challengeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  challengeTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  challengeTitleComplete: {
    color: '#10B981',
  },
  challengeDesc: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 4,
  },
  xpBadgeComplete: {
    backgroundColor: '#10B981',
  },
  xpBadgeText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: '#FFD700',
  },
  xpBadgeTextComplete: {
    color: '#FFFFFF',
  },

  miniProgress: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: '#FFD700',
  },

  achievementsRow: {
    gap: 12,
    paddingRight: 20,
  },
  achievementCard: {
    width: 110,
    backgroundColor: '#1A2028',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  achievementIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  achievementTitle: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  achievementTitleLocked: {
    color: '#8E8E93',
  },
  achievementXP: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#FFD700',
    marginTop: 4,
  },
  achievementCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  achievementCountText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: '#FFD700',
  },

  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2028',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  leaderboardRowMe: {
    borderWidth: 1.5,
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.06)',
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: '#8E8E93',
  },
  leaderboardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  leaderboardName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  leaderboardNameMe: {
    color: '#FFD700',
  },
  leaderboardBadge: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 1,
  },
  leaderboardXP: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  leaderboardPoints: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: '#FFD700',
  },

  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2028',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  historyIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyInfo: {
    flex: 1,
    marginLeft: 10,
  },
  historyAction: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  historyDate: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
  historyXP: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: '#FFD700',
  },

  emptySection: {
    padding: 20,
    alignItems: 'center',
  },
  emptySectionText: {
    fontSize: 14,
    color: '#8E8E93',
  },
});
