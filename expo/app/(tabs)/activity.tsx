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
import { Plus, Calendar } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { router } from 'expo-router';
import { toLocalDateString } from '@/lib/date-utils';

import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { useUser } from '@/providers/UserProvider';
import { Game } from '@/types';
import GameCard from '@/components/GameCard';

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

const LEVEL_FILTERS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function GamesScreen() {
  const [selectedTab, setSelectedTab] = useState<'browse' | 'myGames'>('browse');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const { user, isSignedIn } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();
  const {
    games,
    myCreatedGames,
    myJoinedGames,
    isLoading,
    leaveGame,
    cancelGame,
    isGameJoined,
    isGameCreator,
    refreshGames,
  } = useGames();

  const todayStr = toLocalDateString(new Date());

  // Browse: filter by skill level, only upcoming
  const filteredGames = useMemo(() => {
    let result = games.filter(g => g.date >= todayStr && g.status !== 'cancelled');
    if (selectedLevel !== 'All') {
      result = result.filter(g => g.skill_level === selectedLevel.toLowerCase());
    }
    return result;
  }, [games, selectedLevel, todayStr]);

  // My Games: split into upcoming and past
  const { upcomingGames, pastGames } = useMemo(() => {
    const all = [...myCreatedGames, ...myJoinedGames];
    // Dedupe by id
    const seen = new Set<string>();
    const unique = all.filter(g => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });

    const upcoming = unique
      .filter(g => g.date >= todayStr && g.status !== 'cancelled')
      .sort((a, b) => a.date === b.date ? a.start_time.localeCompare(b.start_time) : a.date.localeCompare(b.date));

    const past = unique
      .filter(g => g.date < todayStr || g.status === 'cancelled')
      .sort((a, b) => b.date.localeCompare(a.date));

    return { upcomingGames: upcoming, pastGames: past };
  }, [myCreatedGames, myJoinedGames, todayStr]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshGames();
    setRefreshing(false);
  };

  const handleGamePress = (game: Game) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/game/${game.id}` as any);
  };

  const renderGamesList = (gamesList: Game[]) =>
    gamesList.map((game) => (
      <GameCard
        key={game.id}
        game={game}
        isJoined={isGameJoined(game.id)}
        isCreator={isGameCreator(game.id)}
        onPress={() => handleGamePress(game)}
        onAction={() => handleGamePress(game)}
        isPending={false}
      />
    ));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.headerSection}>
        <Text style={styles.title}>Matches</Text>
        <Text style={styles.subtitle}>Cricket in the Pacific Northwest</Text>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'browse' && styles.tabActive]}
          onPress={() => setSelectedTab('browse')}
        >
          <Text style={[styles.tabText, selectedTab === 'browse' && styles.tabTextActive]}>
            Browse
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'myGames' && styles.tabActive]}
          onPress={() => setSelectedTab('myGames')}
        >
          <Text style={[styles.tabText, selectedTab === 'myGames' && styles.tabTextActive]}>
            My Matches
          </Text>
          {upcomingGames.length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{upcomingGames.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Level Filters (browse tab only) */}
      {selectedTab === 'browse' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {LEVEL_FILTERS.map((level) => (
            <TouchableOpacity
              key={level}
              style={[styles.filterChip, selectedLevel === level && styles.filterChipActive]}
              onPress={() => setSelectedLevel(level)}
            >
              <Text style={[styles.filterChipText, selectedLevel === level && styles.filterChipTextActive]}>
                {level}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* My Games stat bar */}
      {selectedTab === 'myGames' && isSignedIn && upcomingGames.length > 0 && (
        <View style={styles.statsBar}>
          <Calendar color={DARK.green} size={16} />
          <Text style={styles.statsText}>
            {upcomingGames.length} upcoming {upcomingGames.length === 1 ? 'match' : 'matches'}
          </Text>
        </View>
      )}

      {/* Game List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} />}
      >
        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={DARK.green} />
            <Text style={styles.emptySubtitle}>Loading matches...</Text>
          </View>
        ) : selectedTab === 'browse' ? (
          filteredGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏏</Text>
              <Text style={styles.emptyTitle}>No matches found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedLevel !== 'All' ? 'Try a different skill level' : 'Be the first to host a match'}
              </Text>
            </View>
          ) : (
            renderGamesList(filteredGames)
          )
        ) : (
          <>
            {/* Upcoming */}
            {upcomingGames.length > 0 && (
              <>
                <Text style={styles.sectionHeader}>Upcoming</Text>
                {renderGamesList(upcomingGames)}
              </>
            )}

            {/* Past Matches */}
            {pastGames.length > 0 && (
              <>
                <Text style={styles.sectionHeader}>Past Matches</Text>
                {renderGamesList(pastGames)}
              </>
            )}

            {upcomingGames.length === 0 && pastGames.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🏏</Text>
                <Text style={styles.emptyTitle}>No matches yet</Text>
                <Text style={styles.emptySubtitle}>Join or host a match to see it here</Text>
              </View>
            )}
          </>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Host Match FAB */}
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          if (!isSignedIn) {
            showAlert('Sign In Required', 'Please sign in to host matches', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign In', onPress: () => router.push('/auth' as any) },
            ]);
            return;
          }
          router.push('/create-game' as any);
        }}
      >
        <Plus color="#000" size={20} />
        <Text style={styles.createButtonText}>Host Match</Text>
      </TouchableOpacity>

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 12,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 28,
    paddingBottom: 12,
    gap: 6,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: DARK.green,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  tabTextActive: {
    color: DARK.text,
  },
  tabBadge: {
    backgroundColor: DARK.green,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000',
  },
  filtersRow: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: DARK.green + '20',
    borderColor: DARK.green,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  filterChipTextActive: {
    color: DARK.green,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  statsText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DARK.text,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
  },
  createButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  createButtonText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '700',
  },
});
