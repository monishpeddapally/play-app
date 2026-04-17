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
import { ChevronLeft, Star, Check, ArrowRight } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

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
      console.warn('Failed to fetch players:', err);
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
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.tint} />
          <Text style={styles.loadingText}>Loading players...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (players.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <ChevronLeft color={Colors.tint} size={22} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rate Players</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.centered}>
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ChevronLeft color={Colors.tint} size={22} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rate Players</Text>
        <Text style={styles.counterText}>{currentPlayerIndex + 1}/{players.length}</Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        {players.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressSegment,
              i <= currentPlayerIndex && styles.progressSegmentActive,
            ]}
          />
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Player card */}
        <View style={styles.playerHero}>
          <View style={styles.playerAvatar}>
            <Text style={styles.playerInitial}>{currentPlayer.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.playerName}>{currentPlayer.name}</Text>
          <Text style={styles.playerRole}>{currentPlayer.primary_role}</Text>
        </View>

        {/* Rating categories — each in a glass row */}
        <View style={styles.glassCard}>
          {RATING_CATEGORIES.map((cat, i) => (
            <View key={cat.key}>
              <View style={styles.ratingRow}>
                <View style={styles.ratingLabelRow}>
                  <Text style={styles.ratingEmoji}>{cat.emoji}</Text>
                  <Text style={styles.ratingLabel}>{cat.label}</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setRating(cat.key, star)}
                      hitSlop={4}
                    >
                      <Star
                        color={star <= currentPlayer.ratings[cat.key] ? Colors.gold : Colors.tertiaryLabel}
                        fill={star <= currentPlayer.ratings[cat.key] ? Colors.gold : 'transparent'}
                        size={28}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              {i < RATING_CATEGORIES.length - 1 && <View style={styles.ratingSeparator} />}
            </View>
          ))}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        {isLastPlayer ? (
          <TouchableOpacity
            style={[styles.ctaButton, !hasRated && styles.ctaDisabled]}
            onPress={handleSubmit}
            disabled={!hasRated || saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Check color="#000" size={18} />
                <Text style={styles.ctaText}>Submit All Ratings</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.ctaButton, !hasRated && styles.ctaDisabled]}
            onPress={handleNext}
            disabled={!hasRated}
          >
            <Text style={styles.ctaText}>Next Player</Text>
            <ArrowRight color="#000" size={18} />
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
    backgroundColor: Colors.bg,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    ...Typography.body,
    color: Colors.tint,
  },
  headerTitle: {
    ...Typography.headline,
    color: Colors.label,
  },
  counterText: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    minWidth: 60,
    textAlign: 'right',
  },

  // Progress
  progressTrack: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    gap: 4,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.tertiaryLabel,
  },
  progressSegmentActive: {
    backgroundColor: Colors.tint,
  },

  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.sm,
  },

  // Player hero
  playerHero: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  playerAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.tintMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  playerInitial: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.tint,
  },
  playerName: {
    ...Typography.title2,
    color: Colors.label,
  },
  playerRole: {
    ...Typography.subheadline,
    color: Colors.secondaryLabel,
    marginTop: 4,
  },

  // Glass card
  glassCard: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },

  // Rating rows — iOS Settings grouped style
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: Layout.screenPadding,
    minHeight: 52,
  },
  ratingSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },
  ratingLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingEmoji: {
    fontSize: 18,
  },
  ratingLabel: {
    ...Typography.body,
    color: Colors.label,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 6,
  },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 12,
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: Colors.tint,
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  ctaDisabled: {
    backgroundColor: Colors.tertiaryLabel,
  },
  ctaText: {
    ...Typography.headline,
    color: '#000',
  },

  loadingText: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },
});
