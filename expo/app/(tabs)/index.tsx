import { useState, useMemo } from 'react';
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
import { Plus } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { Game } from '@/types';
import GameCard from '@/components/GameCard';
import CricketAvatar from '@/components/CricketAvatar';
import { useCustomAlert } from '@/components/CustomAlert';
import { toLocalDateString } from '@/lib/date-utils';
import { Colors, Typography, Spacing, Layout, CommonStyles } from '@/lib/design-system';

type DateFilter = 'all' | 'today' | 'tomorrow' | 'weekend';

export default function HomeScreen() {
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const { user, isSignedIn } = useUser();
  const { games, isLoading, refreshGames, isGameJoined, isGameCreator } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const filteredGames = useMemo(() => {
    if (dateFilter === 'all') return games;

    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));

    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilSat = (6 - dayOfWeek + 7) % 7 || 7;
    const sat = new Date(now);
    sat.setDate(sat.getDate() + daysUntilSat);
    const sun = new Date(sat);
    sun.setDate(sun.getDate() + 1);
    const satStr = toLocalDateString(sat);
    const sunStr = toLocalDateString(sun);

    let result = games;
    if (dateFilter === 'today') {
      result = result.filter(g => g.date === today);
    } else if (dateFilter === 'tomorrow') {
      result = result.filter(g => g.date === tomorrow);
    } else if (dateFilter === 'weekend') {
      result = result.filter(g => g.date === satStr || g.date === sunStr);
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

  const filters: { key: DateFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'today', label: 'Today' },
    { key: 'tomorrow', label: 'Tomorrow' },
    { key: 'weekend', label: 'Weekend' },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Large Title Header — Apple style */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.largeTitle}>Open Games</Text>
              <Text style={styles.subtitle}>Pacific Northwest</Text>
            </View>
            {user && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/profile' as Href)}
              >
                <CricketAvatar avatarId={user.avatar_id} fallbackName={user.name} size={36} />
              </TouchableOpacity>
            )}
          </View>

          {/* Host Button — compact pill, Apple HIG inline style */}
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
            activeOpacity={0.7}
          >
            <Plus color={Colors.tint} size={16} strokeWidth={2.5} />
            <Text style={styles.hostButtonText}>Host a Game</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Tabs — Apple segmented style */}
        <View style={styles.filterRow}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, dateFilter === f.key && styles.filterChipActive]}
              onPress={() => {
                setDateFilter(f.key);
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text style={[styles.filterText, dateFilter === f.key && styles.filterTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
          {!isLoading && (
            <Text style={styles.countLabel}>{filteredGames.length}</Text>
          )}
        </View>

        {/* Games List — inset grouped list pattern */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.tint} />
          }
        >
          {isLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={Colors.tint} />
              <Text style={styles.emptySubtitle}>Loading games...</Text>
            </View>
          ) : filteredGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏏</Text>
              <Text style={styles.emptyTitle}>No games available</Text>
              <Text style={styles.emptySubtitle}>Create one and invite friends</Text>
            </View>
          ) : (
            <View style={styles.listContainer}>
              {filteredGames.map((game, index) => (
                <View key={game.id}>
                  {index > 0 && <View style={styles.separator} />}
                  <GameCard
                    game={game}
                    isJoined={isGameJoined(game.id)}
                    isCreator={isGameCreator(game.id)}
                    onPress={() => handleGamePress(game)}
                    isPending={false}
                  />
                </View>
              ))}
            </View>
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
    backgroundColor: Colors.bg,
  },
  header: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: 8,
    paddingBottom: Spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  largeTitle: {
    ...Typography.largeTitle,
    color: Colors.label,
  },
  subtitle: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },
  hostButton: {
    backgroundColor: Colors.tintMuted,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Layout.pillRadius,
    gap: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.tintGlass,
  },
  hostButtonText: {
    ...Typography.subheadline,
    fontWeight: '600' as const,
    color: Colors.tint,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    gap: 6,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.cardBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  filterChipActive: {
    backgroundColor: Colors.label,
  },
  filterText: {
    ...Typography.footnote,
    fontWeight: '500',
    color: Colors.secondaryLabel,
  },
  filterTextActive: {
    color: Colors.bg,
  },
  countLabel: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    marginLeft: 'auto',
  },
  scrollContent: {
    paddingTop: 0,
  },
  listContainer: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    ...Typography.headline,
    color: Colors.label,
    marginTop: 8,
  },
  emptySubtitle: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    marginTop: 4,
  },
});
