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
import { MapPin, Clock, Users, TrendingUp, Plus, Swords } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { router } from 'expo-router';
import { toLocalDateString } from '@/lib/date-utils';

import Colors from '@/constants/colors';
import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { Game } from '@/types';

const SPORT_FILTERS = ['All', 'Pickleball', 'Tennis', 'Badminton', 'Basketball', 'Volleyball', 'Racquetball', 'Squash', 'Table Tennis', 'Swimming', 'Rock Climbing'];
const LEVEL_FILTERS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];

export default function GamesScreen() {
  const [selectedTab, setSelectedTab] = useState<'browse' | 'myGames'>('browse');
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All Levels');
  const { user, isSignedIn } = useUser();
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

  const handleJoinGame = async (game: Game) => {
    if (!isSignedIn) {
      Alert.alert('Sign In Required', 'Please sign in to join games', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth' as any) },
      ]);
      return;
    }

    if (isGameJoined(game.id)) {
      if (isGameCreator(game.id)) {
        Alert.alert(
          'Cancel Game?',
          'As the creator, leaving will cancel this game for all players.',
          [
            { text: 'Keep Game', style: 'cancel' },
            {
              text: 'Cancel Game',
              style: 'destructive',
              onPress: async () => {
                try {
                  await cancelGame.mutateAsync(game.id);
                  safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
                } catch (error: any) {
                  Alert.alert('Error', error.message || 'Failed to cancel game');
                }
              },
            },
          ]
        );
      } else {
        Alert.alert('Leave Game?', `Leave this ${game.sport} game?`, [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: async () => {
              try {
                await leaveGame.mutateAsync(game.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch (error: any) {
                Alert.alert('Error', error.message || 'Failed to leave game');
              }
            },
          },
        ]);
      }
      return;
    }

    if (game.current_players >= game.max_players) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Game Full', 'This game has no spots left');
      return;
    }

    try {
      await joinGame.mutateAsync(game.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Joined!', `You joined the ${game.sport} game at ${game.venue_name || 'the venue'}`);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to join game');
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return '#34C759';
      case 'intermediate': return '#FF9500';
      case 'advanced': return '#FF3B30';
      default: return Colors.light.secondaryText;
    }
  };

  const getSportEmoji = (sport: string) => {
    const s = sport?.toLowerCase() || '';
    if (s.includes('badminton')) return '\u{1F3F8}';
    if (s.includes('football') || s.includes('soccer')) return '\u26BD';
    if (s.includes('tennis')) return '\u{1F3BE}';
    if (s.includes('basketball')) return '\u{1F3C0}';
    if (s.includes('pickleball')) return '\u{1F3D3}';
    return '\u{1F3CF}';
  };

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const renderGameCard = (game: Game) => {
    const joined = isGameJoined(game.id);
    const isCreator = isGameCreator(game.id);
    const spotsLeft = game.max_players - game.current_players;
    const isFull = spotsLeft <= 0;

    return (
      <TouchableOpacity
        key={game.id}
        style={styles.gameCard}
        activeOpacity={0.7}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push(`/game/${game.id}` as any);
        }}
      >
        <View style={styles.cardHeader}>
          <View style={styles.sportIconContainer}>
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
          {isCreator && (
            <View style={styles.creatorBadge}>
              <Text style={styles.creatorBadgeText}>Host</Text>
            </View>
          )}
        </View>

        <View style={styles.venueInfo}>
          <MapPin color={Colors.light.secondaryText} size={14} />
          <View style={styles.venueTextContainer}>
            <Text style={styles.venueName} numberOfLines={1}>{game.venue_name || 'Venue'}</Text>
            <Text style={styles.venueLocation} numberOfLines={1}>{game.venue_location || ''}</Text>
          </View>
        </View>

        <View style={styles.timeInfo}>
          <Clock color={Colors.light.secondaryText} size={14} />
          <Text style={styles.timeText}>
            {formatDate(game.date)} {'\u2022'} {game.start_time} - {game.end_time}
          </Text>
        </View>

        <View style={styles.playersInfo}>
          <Users color={Colors.light.primary} size={14} />
          <Text style={styles.playersText}>
            {game.current_players}/{game.max_players} players
          </Text>
          <View style={[styles.spotsLeft, isFull && styles.spotsLeftFull]}>
            <Text style={[styles.spotsLeftText, isFull && styles.spotsLeftTextFull]}>
              {isFull ? 'Full' : `${spotsLeft} spots left`}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.organizerInfo}>
            <View style={styles.organizerAvatar}>
              <Text style={styles.organizerInitial}>
                {(game.creator_name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.organizerName} numberOfLines={1}>{game.creator_name || 'Unknown'}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.joinButton,
              joined && styles.joinButtonJoined,
              isFull && !joined && styles.joinButtonDisabled,
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleJoinGame(game);
            }}
            disabled={(isFull && !joined) || joinGame.isPending || leaveGame.isPending}
          >
            {(joinGame.isPending || leaveGame.isPending) ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.joinButtonText}>
                {joined
                  ? (isCreator ? 'Cancel' : 'Leave')
                  : game.price_per_player
                    ? `Join \u2022 $${game.price_per_player}`
                    : 'Join Free'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
            {SPORT_FILTERS.map((sport) => (
              <TouchableOpacity
                key={sport}
                style={[styles.filterChip, selectedSport === sport && styles.filterChipActive]}
                onPress={() => setSelectedSport(sport)}
              >
                <Text style={[styles.filterText, selectedSport === sport && styles.filterTextActive]}>
                  {sport}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
            {LEVEL_FILTERS.map((level) => (
              <TouchableOpacity
                key={level}
                style={[styles.filterChip, selectedLevel === level && styles.filterChipActive]}
                onPress={() => setSelectedLevel(level)}
              >
                <Text style={[styles.filterText, selectedLevel === level && styles.filterTextActive]}>
                  {level}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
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
            filteredGames.map(renderGameCard)
          )
        ) : (
          myAllGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Swords color={Colors.light.secondaryText} size={56} />
              <Text style={styles.emptyTitle}>No games yet</Text>
              <Text style={styles.emptySubtitle}>Join or create a game to see it here</Text>
            </View>
          ) : (
            myAllGames.map(renderGameCard)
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
            Alert.alert('Sign In Required', 'Please sign in to create games', [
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
  filtersRow: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  gameCard: {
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
    backgroundColor: Colors.light.background,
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
    backgroundColor: Colors.light.primary,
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
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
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
