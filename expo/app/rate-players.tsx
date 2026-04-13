import { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Star, Check } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
  gold: '#FFD700',
};

const RATING_CATEGORIES = [
  { key: 'batting_rating', label: 'Batting', emoji: '🏏' },
  { key: 'bowling_rating', label: 'Bowling', emoji: '🎯' },
  { key: 'fielding_rating', label: 'Fielding', emoji: '🧤' },
  { key: 'sportsmanship_rating', label: 'Sportsmanship', emoji: '🤝' },
];

interface PlayerToRate {
  user_id: string;
  name: string;
  primary_role?: string;
  ratings: Record<string, number>;
}

export default function RatePlayersScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const { user } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [players, setPlayers] = useState<PlayerToRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);

  const fetchPlayers = useCallback(async () => {
    if (!gameId || !user?.id) return;
    try {
      // Get participants excluding current user
      const { data, error } = await supabase
        .from('game_participants')
        .select('user_id, user:users(name, primary_role)')
        .eq('game_id', gameId)
        .neq('user_id', user.id);

      if (error) throw error;

      const playerList = (data || []).map((p: any) => ({
        user_id: p.user_id,
        name: p.user?.name || 'Player',
        primary_role: p.user?.primary_role || 'Player',
        ratings: {
          batting_rating: 0,
          bowling_rating: 0,
          fielding_rating: 0,
          sportsmanship_rating: 0,
        },
      }));

      setPlayers(playerList);
    } catch (err) {
      console.error('Failed to fetch players:', err);
    } finally {
      setLoading(false);
    }
  }, [gameId, user?.id]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  const setRating = (category: string, value: number) => {
    setPlayers(prev => {
      const updated = [...prev];
      updated[currentPlayerIndex] = {
        ...updated[currentPlayerIndex],
        ratings: {
          ...updated[currentPlayerIndex].ratings,
          [category]: value,
        },
      };
      return updated;
    });
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleNext = () => {
    if (currentPlayerIndex < players.length - 1) {
      setCurrentPlayerIndex(currentPlayerIndex + 1);
      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleSubmit = async () => {
    if (!user?.id || !gameId) return;
    setSaving(true);
    try {
      const ratings = players.map(p => ({
        game_id: gameId,
        rater_id: user.id,
        rated_user_id: p.user_id,
        batting_rating: p.ratings.batting_rating,
        bowling_rating: p.ratings.bowling_rating,
        fielding_rating: p.ratings.fielding_rating,
        sportsmanship_rating: p.ratings.sportsmanship_rating,
      }));

      const { error } = await supabase
        .from('player_ratings')
        .insert(ratings);

      if (error) throw error;

      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Ratings Submitted', 'Thanks for rating your teammates.', [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to submit ratings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={DARK.green} />
          <Text style={styles.loadingText}>Loading players...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (players.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rate Players</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>No players to rate</Text>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  const currentPlayer = players[currentPlayerIndex];
  const isLastPlayer = currentPlayerIndex === players.length - 1;
  const hasRated = Object.values(currentPlayer.ratings).some(r => r > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rate Players</Text>
        <Text style={styles.counterText}>{currentPlayerIndex + 1}/{players.length}</Text>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        {players.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i <= currentPlayerIndex && styles.progressDotActive,
            ]}
          />
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Player */}
        <View style={styles.playerCard}>
          <View style={styles.playerAvatar}>
            <Text style={styles.playerInitial}>{currentPlayer.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.playerName}>{currentPlayer.name}</Text>
          <Text style={styles.playerRole}>{currentPlayer.primary_role}</Text>
        </View>

        {/* Rating Categories */}
        {RATING_CATEGORIES.map((cat) => (
          <View key={cat.key} style={styles.ratingCard}>
            <View style={styles.ratingHeader}>
              <Text style={styles.ratingEmoji}>{cat.emoji}</Text>
              <Text style={styles.ratingLabel}>{cat.label}</Text>
            </View>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(cat.key, star)}
                  style={styles.starBtn}
                >
                  <Star
                    color={star <= currentPlayer.ratings[cat.key] ? DARK.gold : DARK.cardBorder}
                    fill={star <= currentPlayer.ratings[cat.key] ? DARK.gold : 'transparent'}
                    size={32}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom */}
      <View style={styles.bottomBar}>
        {isLastPlayer ? (
          <TouchableOpacity
            style={[styles.submitBtn, !hasRated && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={!hasRated || saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Check color="#000" size={20} />
                <Text style={styles.submitBtnText}>Submit All Ratings</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, !hasRated && styles.btnDisabled]}
            onPress={handleNext}
            disabled={!hasRated}
          >
            <Text style={styles.nextBtnText}>Next Player</Text>
          </TouchableOpacity>
        )}
      </View>

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DARK.text,
  },
  counterText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 6,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: DARK.cardBorder,
  },
  progressDotActive: {
    backgroundColor: DARK.green,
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
  emptyText: {
    fontSize: 16,
    color: DARK.secondaryText,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  playerCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  playerAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: DARK.green + '30',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  playerInitial: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.green,
  },
  playerName: {
    fontSize: 22,
    fontWeight: '700',
    color: DARK.text,
  },
  playerRole: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
  },
  ratingCard: {
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  ratingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  ratingEmoji: {
    fontSize: 20,
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.text,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  starBtn: {
    padding: 4,
  },
  bottomBar: {
    padding: 16,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: DARK.green,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
  nextBtn: {
    backgroundColor: DARK.green,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
  btnDisabled: {
    backgroundColor: DARK.cardBorder,
  },
});
