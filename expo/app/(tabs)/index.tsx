import { useCallback, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, ChevronRight, Zap } from 'lucide-react-native';
import { router, Href, useFocusEffect } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { Game } from '@/types';
import GameCard from '@/components/GameCard';
import CricketAvatar from '@/components/CricketAvatar';
import { useCustomAlert } from '@/components/CustomAlert';
import { toLocalDateString, isGameUpcoming } from '@/lib/date-utils';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

type DateFilter = 'today' | 'tomorrow' | 'weekend' | 'week' | 'all';

export default function HomeScreen() {
  // Default: 'week' — most users are planning for the next few days, not
  // hunting for matches 3 weeks out. 'All' is still one tap away for people
  // who want to see further. This reduces the 'no games' feel when the
  // overall database is sparse but the next 7 days are active, and surfaces
  // the matches a player can realistically show up to.
  const [dateFilter, setDateFilter] = useState<DateFilter>('week');
  const [refreshing, setRefreshing] = useState(false);
  const { user, isSignedIn } = useUser();
  const { games, myCreatedGames, myJoinedGames, isLoading, refreshGames, isGameJoined, isGameCreator } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  // Refresh games list whenever the Home tab regains focus. This ensures a
  // match the user just created (and then tapped back to Home) appears
  // immediately rather than after the stale window.
  useFocusEffect(
    useCallback(() => {
      refreshGames();
    }, [refreshGames])
  );

  // "Today's match" banner: surfaces the match the user is going to *today*
  // so they don't have to dig into the Activity tab. Host's created match
  // wins over a joined match if somehow both exist. Cancelled matches never
  // show. If there are multiple, pick the earliest by start_time.
  const todaysMatch = useMemo<Game | null>(() => {
    if (!isSignedIn) return null;
    const now = new Date();
    const today = toLocalDateString(now);
    // Only show matches that are today AND haven't already ended — otherwise
    // a 9am match stays on the banner all afternoon.
    const mine: Game[] = [
      ...(myCreatedGames || []),
      ...(myJoinedGames || []),
    ].filter((g) => g && g.date === today && g.status !== 'cancelled' && isGameUpcoming(g, now));
    if (mine.length === 0) return null;
    // Stable: earliest start_time first. start_time format is 'HH:MM AM/PM'.
    return [...mine].sort((a, b) => {
      const parse = (t: string) => {
        const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((t || '').trim());
        if (!m) return 0;
        let h = parseInt(m[1], 10) % 12;
        if (m[3].toUpperCase() === 'PM') h += 12;
        return h * 60 + parseInt(m[2], 10);
      };
      return parse(a.start_time) - parse(b.start_time);
    })[0];
  }, [isSignedIn, myCreatedGames, myJoinedGames]);

  const filteredGames = useMemo(() => {
    // Drop matches that have already happened today. Server query filters
    // by date >= today but that keeps this morning's 9am match in the list
    // all afternoon. isGameUpcoming looks at end_time (or start_time + 3h)
    // so a match disappears from Browse once it's actually over.
    //
    // Also defensively filter by status client-side: the server query
    // already restricts to ['open','full'], but a host who just cancelled
    // their own match sees it linger in the Browse list until the cache
    // refetches. A cached game whose status has flipped to 'cancelled'
    // (via optimistic update) or 'completed' must not appear here.
    const now = new Date();
    const liveGames = games.filter(
      g => (g.status === 'open' || g.status === 'full') && isGameUpcoming(g, now),
    );

    if (dateFilter === 'all') return liveGames;

    const today = toLocalDateString(now);
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));

    // Find next Saturday and Sunday
    const dayOfWeek = now.getDay();
    const daysUntilSat = (6 - dayOfWeek + 7) % 7 || 7;
    const sat = new Date(now);
    sat.setDate(sat.getDate() + daysUntilSat);
    const sun = new Date(sat);
    sun.setDate(sun.getDate() + 1);
    const satStr = toLocalDateString(sat);
    const sunStr = toLocalDateString(sun);

    // 'week' = today through +6 days inclusive (rolling 7-day window). We
    // build the set of YYYY-MM-DD strings once to avoid string comparisons
    // that break on timezone/DST edges.
    const weekSet = new Set<string>();
    for (let i = 0; i < 7; i++) {
      weekSet.add(toLocalDateString(new Date(Date.now() + i * 86400000)));
    }

    let result = liveGames;
    if (dateFilter === 'today') {
      result = result.filter(g => g.date === today);
    } else if (dateFilter === 'tomorrow') {
      result = result.filter(g => g.date === tomorrow);
    } else if (dateFilter === 'weekend') {
      result = result.filter(g => g.date === satStr || g.date === sunStr);
    } else if (dateFilter === 'week') {
      result = result.filter(g => weekSet.has(g.date));
    }
    return result;
  }, [games, dateFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshGames();
    } catch (e) {
      // Silently fail on refresh
    } finally {
      setRefreshing(false);
    }
  };

  const handleGamePress = (game: Game) => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/game/${game.id}` as any);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Play</Text>
              <View style={styles.locationRow}>
                <MapPin color={DARK.secondaryText} size={13} />
                <Text style={styles.subtitle}>Pacific Northwest</Text>
              </View>
            </View>
            {user && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/profile' as Href)}
              >
                <CricketAvatar avatarId={user.avatar_id} fallbackName={user.name} size={40} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.hostButton}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
              if (!isSignedIn) {
                showAlert('Sign In Required', 'Please sign in to host a game', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign In', onPress: () => router.push('/auth' as Href) },
                ]);
                return;
              }
              router.push('/create-game' as Href);
            }}
          >
            <Text style={styles.hostButtonIcon}>+</Text>
            <Text style={styles.hostButtonText}>Host a Game</Text>
          </TouchableOpacity>
        </View>

        {/* Today's match banner — only for signed-in users with a match today */}
        {todaysMatch && (
          <TouchableOpacity
            style={styles.todayBanner}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              router.push(`/game/${todaysMatch.id}` as any);
            }}
            activeOpacity={0.85}
          >
            <View style={styles.todayIconWrap}>
              <Zap color={DARK.green} size={18} fill={DARK.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.todayKicker}>TODAY · {todaysMatch.start_time}</Text>
              <Text style={styles.todayTitle} numberOfLines={1}>
                {todaysMatch.venue_name || 'Cricket match'}
              </Text>
            </View>
            <ChevronRight color={DARK.secondaryText} size={18} />
          </TouchableOpacity>
        )}

        {/* Open Games Header + Filters */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Open Games</Text>
          {!isLoading && <Text style={styles.sectionCount}>{filteredGames.length} games</Text>}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {(['week', 'today', 'tomorrow', 'weekend', 'all'] as DateFilter[]).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, dateFilter === f && styles.filterChipActive]}
              onPress={() => {
                setDateFilter(f);
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text style={[styles.filterText, dateFilter === f && styles.filterTextActive]}>
                {f === 'all'
                  ? 'All'
                  : f === 'weekend'
                  ? 'This Weekend'
                  : f === 'week'
                  ? 'This Week'
                  : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Games List */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} />
          }
        >
          {isLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={DARK.green} />
              <Text style={styles.emptySubtitle}>Loading games...</Text>
            </View>
          ) : filteredGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏏</Text>
              <Text style={styles.emptyTitle}>No games available</Text>
              <Text style={styles.emptySubtitle}>Create one and invite friends!</Text>
            </View>
          ) : (
            filteredGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                isJoined={isGameJoined(game.id)}
                isCreator={isGameCreator(game.id)}
                onPress={() => handleGamePress(game)}
                isPending={false}
              />
            ))
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
      <AlertComponent />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: DARK.green,
    letterSpacing: -0.8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    fontWeight: '500',
  },

  hostButton: {
    backgroundColor: DARK.green,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  hostButtonIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  hostButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  filterChipActive: {
    backgroundColor: DARK.green + '20',
    borderColor: DARK.green,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  filterTextActive: {
    color: DARK.green,
  },
  todayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 14,
    backgroundColor: DARK.green + '14',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DARK.green + '40',
  },
  todayIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.green + '22',
    justifyContent: 'center',
    alignItems: 'center',
  },
  todayKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: DARK.green,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  todayTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DARK.text,
  },
  sectionCount: {
    fontSize: 14,
    fontWeight: '500',
    color: DARK.secondaryText,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: DARK.text,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
  },
});
