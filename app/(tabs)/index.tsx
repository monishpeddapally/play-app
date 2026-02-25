import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, ChevronRight, Flame, Zap, Trophy, Target, Plus } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { useQuery } from '@tanstack/react-query';

import Colors from '@/constants/colors';
import { supabase } from '@/lib/supabase-client';
import { useStreak } from '@/providers/StreakProvider';
import { useKarma } from '@/providers/KarmaProvider';
import { useUser } from '@/providers/UserProvider';
import { useGames } from '@/providers/GamesProvider';
import { getLeagueForXP, getLeagueProgress, LEAGUE_TIERS } from '@/constants/gamification';
import { toLocalDateString } from '@/lib/date-utils';
import ProgressRing from '@/components/ProgressRing';
import { Game } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SPORT_FILTERS = [
  { label: 'All', emoji: '🏆' },
  { label: 'Cricket', emoji: '🏏' },
  { label: 'Football', emoji: '⚽' },
  { label: 'Badminton', emoji: '🏸' },
  { label: 'Tennis', emoji: '🎾' },
  { label: 'Basketball', emoji: '🏀' },
  { label: 'Pickleball', emoji: '🏓' },
  { label: 'Volleyball', emoji: '🏐' },
  { label: 'Swimming', emoji: '🏊' },
];

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3040',
  text: '#FFFFFF',
  secondaryText: '#8899A6',
  accent: '#00D084',
  streakOrange: '#FF6B35',
  xpGold: '#FFD700',
  green: '#00D084',
  greenBg: 'rgba(0, 208, 132, 0.12)',
  orangeBg: 'rgba(255, 107, 53, 0.12)',
  goldBg: 'rgba(255, 215, 0, 0.10)',
};

function getSportEmoji(sport: string): string {
  const s = sport?.toLowerCase() || '';
  if (s.includes('cricket')) return '🏏';
  if (s.includes('football') || s.includes('soccer')) return '⚽';
  if (s.includes('badminton')) return '🏸';
  if (s.includes('tennis')) return '🎾';
  if (s.includes('basketball')) return '🏀';
  if (s.includes('pickleball')) return '🏓';
  if (s.includes('volleyball')) return '🏐';
  if (s.includes('swimming')) return '🏊';
  if (s.includes('squash')) return '🎯';
  return '🏆';
}

function getSportColor(sport: string): string {
  const s = sport?.toLowerCase() || '';
  if (s.includes('cricket')) return '#00D084';
  if (s.includes('football')) return '#3B82F6';
  if (s.includes('badminton')) return '#F59E0B';
  if (s.includes('tennis')) return '#10B981';
  if (s.includes('basketball')) return '#EF4444';
  if (s.includes('pickleball')) return '#8B5CF6';
  if (s.includes('volleyball')) return '#EC4899';
  return '#00D084';
}

function getLevelColor(level: string): string {
  switch (level) {
    case 'beginner': return '#34C759';
    case 'intermediate': return '#FF9500';
    case 'advanced': return '#FF3B30';
    default: return DARK.secondaryText;
  }
}

function getXPForSport(sport: string): number {
  const s = sport?.toLowerCase() || '';
  if (s.includes('cricket')) return 50;
  if (s.includes('football')) return 40;
  if (s.includes('badminton')) return 35;
  if (s.includes('tennis')) return 45;
  if (s.includes('basketball')) return 40;
  return 30;
}

function HeroSection() {
  const { user, isSignedIn } = useUser();
  const { totalPoints } = useKarma();
  const league = getLeagueForXP(totalPoints);

  const firstName = user?.name?.split(' ')[0] || 'Player';

  return (
    <View style={heroStyles.container}>
      <View style={heroStyles.row}>
        <View style={heroStyles.textCol}>
          <Text style={heroStyles.greeting}>Hey, {firstName}! 👋</Text>
          <View style={heroStyles.leagueBadge}>
            <View style={[heroStyles.leagueDot, { backgroundColor: league.color }]} />
            <Text style={[heroStyles.leagueText, { color: league.color }]}>
              {league.name} League
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => {
            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
            if (isSignedIn) {
              router.push('/karma' as Href);
            } else {
              router.push('/auth' as Href);
            }
          }}
        >
          <View style={heroStyles.avatar}>
            <Text style={heroStyles.avatarText}>
              {(user?.name || 'P').charAt(0).toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StatsCards() {
  const { isSignedIn } = useUser();
  const { streak, completedChallengesCount, totalChallenges } = useStreak();
  const { totalPoints } = useKarma();
  const league = getLeagueForXP(totalPoints);
  const leagueProgress = getLeagueProgress(totalPoints);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const { games } = useGames();

  const todayStr = toLocalDateString(new Date());
  const todayGames = useMemo(() => {
    return games.filter(g => g.date === todayStr && g.status === 'open');
  }, [games, todayStr]);

  const goalProgress = totalChallenges > 0
    ? Math.round((completedChallengesCount / totalChallenges) * 100)
    : 0;

  useEffect(() => {
    if (streak.currentStreak > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 900, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [streak.currentStreak]);

  if (!isSignedIn) return null;

  const currentLeagueIdx = LEAGUE_TIERS.findIndex(l => l.name === league.name);
  const nextLeague = currentLeagueIdx < LEAGUE_TIERS.length - 1
    ? LEAGUE_TIERS[currentLeagueIdx + 1]
    : null;

  return (
    <View style={statsStyles.wrapper}>
      <View style={statsStyles.cardsRow}>
        <Pressable
          style={statsStyles.goalCard}
          onPress={() => {
            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
            router.push('/karma' as Href);
          }}
        >
          <ProgressRing
            progress={goalProgress}
            size={80}
            strokeWidth={7}
            color={DARK.green}
            bgColor="rgba(0, 208, 132, 0.15)"
          >
            <Text style={statsStyles.goalNumber}>{completedChallengesCount}/{totalChallenges}</Text>
          </ProgressRing>
          <Text style={statsStyles.goalLabel}>quests today</Text>
        </Pressable>

        <Pressable
          style={statsStyles.streakCard}
          onPress={() => {
            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
            router.push('/karma' as Href);
          }}
        >
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Flame
              color={streak.currentStreak > 0 ? DARK.streakOrange : DARK.secondaryText}
              size={32}
              fill={streak.currentStreak > 0 ? DARK.streakOrange : 'none'}
            />
          </Animated.View>
          <Text style={statsStyles.streakNumber}>{streak.currentStreak}</Text>
          <Text style={statsStyles.streakLabel}>day streak</Text>
        </Pressable>
      </View>

      <Pressable
        style={statsStyles.xpBar}
        onPress={() => {
          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
          router.push('/karma' as Href);
        }}
      >
        <View style={statsStyles.xpLabelRow}>
          <View style={statsStyles.xpLeft}>
            <Trophy color={league.color} size={16} />
            <Text style={[statsStyles.xpLevelText, { color: league.color }]}>
              {league.name}
            </Text>
          </View>
          <View style={statsStyles.xpRight}>
            <Zap color={DARK.xpGold} size={14} fill={DARK.xpGold} />
            <Text style={statsStyles.xpValueText}>
              {totalPoints}{nextLeague ? ` / ${nextLeague.minXP}` : ''} XP
            </Text>
          </View>
        </View>
        <View style={statsStyles.xpTrack}>
          <View style={[statsStyles.xpFill, { width: `${leagueProgress}%`, backgroundColor: league.color }]} />
        </View>
      </Pressable>
    </View>
  );
}

function GameCard({ game }: { game: Game }) {
  const sportColor = getSportColor(game.sport);
  const spotsLeft = game.max_players - game.current_players;
  const xpReward = getXPForSport(game.sport);

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <TouchableOpacity
      style={gameStyles.card}
      activeOpacity={0.7}
      onPress={() => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/game/${game.id}` as Href);
      }}
    >
      <View style={gameStyles.cardTop}>
        <View style={[gameStyles.sportTag, { backgroundColor: sportColor + '20' }]}>
          <Text style={gameStyles.sportEmoji}>{getSportEmoji(game.sport)}</Text>
          <Text style={[gameStyles.sportTagText, { color: sportColor }]}>{game.sport}</Text>
        </View>
        <View style={gameStyles.xpBadge}>
          <Zap color={DARK.xpGold} size={12} fill={DARK.xpGold} />
          <Text style={gameStyles.xpBadgeText}>+{xpReward} XP</Text>
        </View>
      </View>

      <Text style={gameStyles.gameName} numberOfLines={1}>
        {game.description || `${game.sport} Game`}
      </Text>

      <View style={gameStyles.infoRow}>
        <MapPin color={DARK.secondaryText} size={13} />
        <Text style={gameStyles.infoText} numberOfLines={1}>
          {game.venue_name || 'Venue'}
        </Text>
      </View>

      <View style={gameStyles.infoRow}>
        <Clock color={DARK.secondaryText} size={13} />
        <Text style={gameStyles.infoText}>
          {formatDate(game.date)} · {game.start_time}
        </Text>
      </View>

      <View style={gameStyles.cardBottom}>
        <View style={gameStyles.hostRow}>
          <View style={[gameStyles.hostAvatar, { backgroundColor: sportColor }]}>
            <Text style={gameStyles.hostInitial}>
              {(game.creator_name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={gameStyles.hostName} numberOfLines={1}>
            {game.creator_name || 'Unknown'}
          </Text>
        </View>

        <View style={gameStyles.rightInfo}>
          <View style={gameStyles.spotsContainer}>
            <Users color={DARK.secondaryText} size={13} />
            <Text style={gameStyles.spotsText}>
              {spotsLeft > 0 ? `${spotsLeft} left` : 'Full'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[gameStyles.levelStrip, { backgroundColor: getLevelColor(game.skill_level) + '20' }]}>
        <Text style={[gameStyles.levelText, { color: getLevelColor(game.skill_level) }]}>
          {game.skill_level.charAt(0).toUpperCase() + game.skill_level.slice(1)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const [selectedSport, setSelectedSport] = useState('All');
  const { user, isSignedIn } = useUser();
  const { games, isLoading: gamesLoading, refreshGames, joinGame, isGameJoined } = useGames();
  const { recordActivity } = useStreak();

  useEffect(() => {
    if (isSignedIn) {
      recordActivity();
    }
  }, [isSignedIn]);

  const filteredGames = useMemo(() => {
    let result = games.filter(g => g.status === 'open' || g.status === 'full');
    if (selectedSport !== 'All') {
      result = result.filter(g => g.sport?.toLowerCase() === selectedSport.toLowerCase());
    }
    return result.slice(0, 20);
  }, [games, selectedSport]);

  const todayStr = toLocalDateString(new Date());
  const todayGames = useMemo(() => {
    return filteredGames.filter(g => g.date === todayStr);
  }, [filteredGames, todayStr]);

  const upcomingGames = useMemo(() => {
    return filteredGames.filter(g => g.date > todayStr);
  }, [filteredGames, todayStr]);

  const handleRefresh = useCallback(() => {
    refreshGames();
  }, [refreshGames]);

  if (gamesLoading) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.loadingContainer} edges={['top']}>
          <ActivityIndicator size="large" color={DARK.green} />
          <Text style={styles.loadingText}>Loading...</Text>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={handleRefresh}
              tintColor={DARK.green}
            />
          }
        >
          <HeroSection />
          <StatsCards />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersRow}
          >
            {SPORT_FILTERS.map(({ label, emoji }) => {
              const isActive = selectedSport === label;
              return (
                <TouchableOpacity
                  key={label}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => {
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedSport(label);
                  }}
                >
                  <Text style={styles.filterEmoji}>{emoji}</Text>
                  <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {todayGames.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today's Games</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/activity' as Href)}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAllText}>See all</Text>
                  <ChevronRight color={DARK.green} size={16} />
                </TouchableOpacity>
              </View>
              {todayGames.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </View>
          )}

          {upcomingGames.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Upcoming Games</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/activity' as Href)}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAllText}>See all</Text>
                  <ChevronRight color={DARK.green} size={16} />
                </TouchableOpacity>
              </View>
              {upcomingGames.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </View>
          )}

          {todayGames.length === 0 && upcomingGames.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏟️</Text>
              <Text style={styles.emptyTitle}>No games available</Text>
              <Text style={styles.emptySubtitle}>Create one and invite friends!</Text>
            </View>
          )}

          <View style={{ height: 140 }} />
        </ScrollView>

        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
            if (!isSignedIn) {
              Alert.alert('Sign In Required', 'Please sign in to create games', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign In', onPress: () => router.push('/auth' as Href) },
              ]);
              return;
            }
            router.push('/create-game' as Href);
          }}
        >
          <Plus color="#FFFFFF" size={20} />
          <Text style={styles.fabText}>New Game</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const heroStyles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textCol: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: DARK.text,
    letterSpacing: -0.5,
  },
  leagueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  leagueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  leagueText: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0, 208, 132, 0.3)',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800' as const,
  },
});

const statsStyles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  goalCard: {
    flex: 1,
    backgroundColor: DARK.card,
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  goalNumber: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: DARK.green,
  },
  goalLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: DARK.secondaryText,
    marginTop: 8,
  },
  streakCard: {
    flex: 1,
    backgroundColor: DARK.card,
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  streakNumber: {
    fontSize: 28,
    fontWeight: '900' as const,
    color: DARK.streakOrange,
    marginTop: 4,
  },
  streakLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  xpBar: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  xpLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  xpLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  xpLevelText: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  xpRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  xpValueText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: DARK.xpGold,
  },
  xpTrack: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 4,
  },
});

const gameStyles = StyleSheet.create({
  card: {
    backgroundColor: DARK.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sportTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
  },
  sportEmoji: {
    fontSize: 14,
  },
  sportTagText: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.goldBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 3,
  },
  xpBadgeText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: DARK.xpGold,
  },
  gameName: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: DARK.text,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500' as const,
    flex: 1,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  hostAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostInitial: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700' as const,
  },
  hostName: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500' as const,
    flex: 1,
  },
  rightInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spotsText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: DARK.secondaryText,
  },
  levelStrip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 10,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '700' as const,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  filtersRow: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: DARK.greenBg,
    borderColor: DARK.green,
  },
  filterEmoji: {
    fontSize: 14,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: DARK.secondaryText,
  },
  filterChipTextActive: {
    color: DARK.green,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: DARK.text,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: DARK.green,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: DARK.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
    textAlign: 'center' as const,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: DARK.secondaryText,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    shadowColor: DARK.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700' as const,
  },
});
