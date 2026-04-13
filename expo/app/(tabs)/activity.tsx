import { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Swords } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { router } from 'expo-router';

import Colors from '@/constants/colors';
import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { useUser } from '@/providers/UserProvider';
import { useKarma } from '@/providers/KarmaProvider';
import { Game } from '@/types';
import GameCard from '@/components/GameCard';
import SportFilterChips from '@/components/SportFilterChips';
import { GAMIFICATION_COLORS } from '@/utils/gamification';
import { KARMA_ACTIONS } from '@/constants/karma';

const SPORT_FILTERS = ['All', 'Pickleball', 'Tennis', 'Badminton', 'Basketball', 'Volleyball', 'Racquetball', 'Squash', 'Table Tennis', 'Swimming', 'Rock Climbing'];
const LEVEL_FILTERS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];

export default function GamesScreen() {
  const [selectedTab, setSelectedTab] = useState<'browse' | 'myGames'>('browse');
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All Levels');
  const [pendingGameId, setPendingGameId] = useState<string | null>(null);
  const { user, isSignedIn } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();
  const karma = useKarma();
  const {
    games,
    myCreatedGames,
    myJoinedGames,
    isLoading,
    joinGame,
    leaveGame,
    cancelGame,
    isGameJoined,
    isGameCreator,
  } = useGames();

  const filteredGames = useMemo(() => {
    let result = games;
    if (selectedSport !== 'All') {
      result = result.filter((g) => g.sport?.toLowerCase() === selectedSport.toLowerCase());
    }
    if (selectedLevel !== 'All Levels') {
      result = result.filter((g) => g.skill_level === selectedLevel.toLowerCase());
    }
    return result;
  }, [games, selectedSport, selectedLevel]);

  const myAllGames = useMemo(() => {
    return [...myCreatedGames, ...myJoinedGames].sort((a, b) => {
      if (a.date === b.date) return a.start_time.localeCompare(b.start_time);
      return a.date.localeCompare(b.date);
    });
  }, [myCreatedGames, myJoinedGames]);

  // Weekly stats for My Games tab
  const weeklyStats = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;
    const thisWeekGames = myAllGames.filter((g) => g.date >= weekStr);
    const xpEarned = thisWeekGames.length * KARMA_ACTIONS.GAME_JOINED;
    return { gamesCount: thisWeekGames.length, xpEarned };
  }, [myAllGames]);

  const handleJoinGame = async (game: Game) => {
    if (!isSignedIn) {
      showAlert('Sign In Required', 'Please sign in to join games', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth' as any) },
      ]);
      return;
    }

    if (isGameJoined(game.id)) {
      if (isGameCreator(game.id)) {
        showAlert(
          'Cancel Game?',
          'As the creator, leaving will cancel this game for all players.',
          [
            { text: 'Keep Game', style: 'cancel' },
            {
              text: 'Cancel Game',
              style: 'destructive',
              onPress: async () => {
                setPendingGameId(game.id);
                try {
                  await cancelGame.mutateAsync(game.id);
                  safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
                } catch (error: any) {
                  showAlert('Error', error.message || 'Failed to cancel game');
                } finally {
                  setPendingGameId(null);
                }
              },
            },
          ]
        );
      } else {
        showAlert('Leave Game?', `Leave this ${game.sport} game?`, [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: async () => {
              setPendingGameId(game.id);
              try {
                await leaveGame.mutateAsync(game.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch (error: any) {
                showAlert('Error', error.message || 'Failed to leave game');
              } finally {
                setPendingGameId(null);
              }
            },
          },
        ]);
      }
      return;
    }

    if (game.current_players >= game.max_players) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert('Game Full', 'This game has no spots left');
      return;
    }

    setPendingGameId(game.id);
    try {
      await joinGame.mutateAsync(game.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert('Joined!', `You joined the ${game.sport} game at ${game.venue_name || 'the venue'}`);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to join game');
    } finally {
      setPendingGameId(null);
    }
  };

  const renderGamesList = (gamesList: Game[]) =>
    gamesList.map((game) => (
      <GameCard
        key={game.id}
        game={game}
        isJoined={isGameJoined(game.id)}
        isCreator={isGameCreator(game.id)}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push(`/game/${game.id}` as any);
        }}
        onAction={() => handleJoinGame(game)}
        isPending={pendingGameId === game.id}
        showXpReward={isSignedIn}
        userId={user?.id}
      />
    ));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerSection}>
        <Text style={styles.title}>Find Games</Text>
        <Text style={styles.subtitle}>Join or create a pickup game</Text>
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
          {selectedTab === 'browse' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'myGames' && styles.tabActive]}
          onPress={() => setSelectedTab('myGames')}
        >
          <Text style={[styles.tabText, selectedTab === 'myGames' && styles.tabTextActive]}>
            My Games
          </Text>
          {selectedTab === 'myGames' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Filters (browse tab only) */}
      {selectedTab === 'browse' && (
        <View>
          <SportFilterChips
            sports={SPORT_FILTERS}
            selected={selectedSport}
            onSelect={setSelectedSport}
            showEmoji
          />
          <SportFilterChips
            sports={LEVEL_FILTERS}
            selected={selectedLevel}
            onSelect={setSelectedLevel}
          />
        </View>
      )}

      {/* My Games weekly stat bar */}
      {selectedTab === 'myGames' && isSignedIn && myAllGames.length > 0 && (
        <View style={styles.weeklyStatBar}>
          <Text style={styles.weeklyStatText}>
            {weeklyStats.gamesCount} games this week
          </Text>
          <View style={styles.weeklyXpPill}>
            <Text style={styles.weeklyXpText}>+{weeklyStats.xpEarned} XP</Text>
          </View>
        </View>
      )}

      {/* Game List */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
            <Text style={styles.emptySubtitle}>Loading games...</Text>
          </View>
        ) : selectedTab === 'browse' ? (
          filteredGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Swords color={Colors.light.secondaryText} size={56} />
              <Text style={styles.emptyTitle}>No games yet</Text>
              <Text style={styles.emptySubtitle}>Be the first to create a game!</Text>
            </View>
          ) : (
            renderGamesList(filteredGames)
          )
        ) : (
          myAllGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Swords color={Colors.light.secondaryText} size={56} />
              <Text style={styles.emptyTitle}>No games yet</Text>
              <Text style={styles.emptySubtitle}>Join or create a game to see it here</Text>
            </View>
          ) : (
            renderGamesList(myAllGames)
          )
        )}

        <View style={{ height: 160 }} />
      </ScrollView>

      {/* Create Game FAB */}
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          if (!isSignedIn) {
            showAlert('Sign In Required', 'Please sign in to create games', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign In', onPress: () => router.push('/auth' as any) },
            ]);
            return;
          }
          router.push('/create-game' as any);
        }}
      >
        <Plus color="#FFFFFF" size={22} />
        <Text style={styles.createButtonText}>Create Game</Text>
      </TouchableOpacity>
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 8,
    marginTop: 8,
  },
  tab: {
    marginRight: 24,
    paddingBottom: 8,
  },
  tabActive: {},
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  tabTextActive: {
    color: Colors.light.text,
  },
  tabIndicator: {
    height: 3,
    backgroundColor: Colors.light.primary,
    borderRadius: 1.5,
    marginTop: 6,
  },
  weeklyStatBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 10,
  },
  weeklyStatText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  weeklyXpPill: {
    backgroundColor: GAMIFICATION_COLORS.xpGold + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  weeklyXpText: {
    fontSize: 12,
    fontWeight: '700',
    color: GAMIFICATION_COLORS.xpGold,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
    marginTop: 4,
  },
  createButton: {
    position: 'absolute',
    bottom: 140,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
