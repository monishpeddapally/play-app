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
import { MapPin, Clock, Users, ChevronRight } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { Game } from '@/types';
import GameCard from '@/components/GameCard';
import { useCustomAlert } from '@/components/CustomAlert';
import { toLocalDateString } from '@/lib/date-utils';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

type DateFilter = 'today' | 'tomorrow' | 'weekend' | 'all';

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

    // Find next Saturday and Sunday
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
    refreshGames();
    setTimeout(() => setRefreshing(false), 1000);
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
                style={styles.avatarCircle}
                onPress={() => router.push('/(tabs)/profile' as Href)}
              >
                <Text style={styles.avatarText}>
                  {(user.name || 'U').charAt(0).toUpperCase()}
                </Text>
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

        {/* Date Filters */}
        <View style={styles.filterRow}>
          {(['all', 'today', 'tomorrow', 'weekend'] as DateFilter[]).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, dateFilter === f && styles.filterChipActive]}
              onPress={() => {
                setDateFilter(f);
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text style={[styles.filterText, dateFilter === f && styles.filterTextActive]}>
                {f === 'all' ? 'All' : f === 'weekend' ? 'This Weekend' : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Open Games Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Open Games</Text>
          {!isLoading && <Text style={styles.sectionCount}>{filteredGames.length} games</Text>}
        </View>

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
    paddingBottom: 12,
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
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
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
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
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
    paddingTop: 4,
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
