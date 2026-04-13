import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, TrendingUp, ArrowLeft, Share2 } from 'lucide-react-native';
import { router, useLocalSearchParams, Href } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { useQuery } from '@tanstack/react-query';
import { toLocalDateString } from '@/lib/date-utils';

import Colors from '@/constants/colors';
import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { trpcVanilla } from '@/lib/trpc';
import { getSportColor, getSportEmoji, getXpRewardForGame, getLevelColor } from '@/utils/gamification';
import { KARMA_ACTIONS } from '@/constants/karma';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isSignedIn } = useUser();
  const { joinGame, leaveGame, cancelGame, isGameJoined, isGameCreator } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const gameQuery = useQuery({
    queryKey: ['game', id],
    queryFn: async () => {
      if (!id) return null;
      try {
        return await trpcVanilla.games.getGame.query({ gameId: id });
      } catch (error) {
        console.error('Failed to fetch game:', error);
        return null;
      }
    },
    enabled: !!id,
  });

  const data = gameQuery.data;
  const game = data?.game;
  const participants = data?.participants || [];

  if (gameQuery.isLoading || !game) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Loading game...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const joined = isGameJoined(game.id);
  const isCreator = isGameCreator(game.id);
  const spotsLeft = game.max_players - game.current_players;
  const isFull = spotsLeft <= 0;

  const sportColor = getSportColor(game.sport);
  const xpReward = getXpRewardForGame(game, user?.id);

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  const handleAction = async () => {
    if (!isSignedIn) {
      showAlert('Sign In Required', 'Please sign in to join games', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth' as any) },
      ]);
      return;
    }

    if (isCreator) {
      showAlert('Cancel Game?', 'This will cancel the game for all players.', [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Game',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelGame.mutateAsync(game.id);
              safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
              router.back();
            } catch (e: any) {
              showAlert('Error', e.message || 'Failed to cancel');
            }
          },
        },
      ]);
      return;
    }

    if (joined) {
      showAlert('Leave Game?', 'Are you sure you want to leave?', [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveGame.mutateAsync(game.id);
              safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
              gameQuery.refetch();
            } catch (e: any) {
              showAlert('Error', e.message || 'Failed to leave');
            }
          },
        },
      ]);
      return;
    }

    if (isFull) {
      showAlert('Game Full', 'No spots available');
      return;
    }

    try {
      await joinGame.mutateAsync(game.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert('Joined!', 'You are now part of this game.');
      gameQuery.refetch();
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to join');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Venue Image */}
        {game.venue_image ? (
          <Image source={{ uri: game.venue_image }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.heroPlaceholder, { backgroundColor: sportColor + '20' }]}>
            <Text style={styles.heroEmoji}>
              {getSportEmoji(game.sport)}
            </Text>
          </View>
        )}

        <View style={styles.content}>
          {/* XP Reward Banner */}
          {!joined && game.status !== 'cancelled' && (
            <View style={styles.xpBanner}>
              <Text style={styles.xpBannerText}>Join to earn +{xpReward} XP</Text>
            </View>
          )}

          {/* Game Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.sportRow}>
              <Text style={styles.sportTitle}>{game.sport}</Text>
              <View style={[styles.levelBadge, { borderColor: getLevelColor(game.skill_level) }]}>
                <TrendingUp color={getLevelColor(game.skill_level)} size={12} />
                <Text style={[styles.levelText, { color: getLevelColor(game.skill_level) }]}>
                  {game.skill_level.charAt(0).toUpperCase() + game.skill_level.slice(1)}
                </Text>
              </View>
            </View>

            {game.status === 'cancelled' && (
              <View style={styles.cancelledBanner}>
                <Text style={styles.cancelledText}>This game has been cancelled</Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <MapPin color={Colors.light.primary} size={18} />
              <TouchableOpacity
                onPress={() => {
                  if (game.venue_id) router.push(`/venue/${game.venue_id}` as Href);
                }}
              >
                <Text style={styles.detailTextLink}>{game.venue_name}</Text>
                <Text style={styles.detailSubtext}>{game.venue_location}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.detailRow}>
              <Clock color={Colors.light.primary} size={18} />
              <View>
                <Text style={styles.detailText}>{formatDate(game.date)}</Text>
                <Text style={styles.detailSubtext}>{game.start_time} - {game.end_time}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Users color={Colors.light.primary} size={18} />
              <View>
                <Text style={styles.detailText}>
                  {game.current_players} / {game.max_players} players
                </Text>
                <Text style={styles.detailSubtext}>
                  {isFull ? 'Game is full' : `${spotsLeft} spots remaining`}
                </Text>
              </View>
            </View>

            {game.price_per_player ? (
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Price per player</Text>
                <Text style={styles.priceValue}>${game.price_per_player}</Text>
              </View>
            ) : (
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Entry</Text>
                <Text style={[styles.priceValue, { color: '#34C759' }]}>Free</Text>
              </View>
            )}
          </View>

          {/* Description */}
          {game.description && (
            <View style={styles.descriptionCard}>
              <Text style={styles.sectionTitle}>About this game</Text>
              <Text style={styles.descriptionText}>{game.description}</Text>
            </View>
          )}

          {/* Players */}
          <View style={styles.playersCard}>
            <Text style={styles.sectionTitle}>Players ({participants.length})</Text>
            {participants.length === 0 ? (
              <Text style={styles.noPlayers}>No players yet</Text>
            ) : (
              participants.map((p: any, index: number) => (
                <View key={p.id || index} style={styles.playerRow}>
                  <View style={styles.playerAvatar}>
                    <Text style={styles.playerInitial}>
                      {(p.user_name || 'P').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.playerName}>{p.user_name || 'Player'}</Text>
                  {p.user_id === game.creator_id && (
                    <View style={styles.hostTag}>
                      <Text style={styles.hostTagText}>Host</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      {game.status !== 'cancelled' && (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              joined && styles.actionButtonLeave,
              isFull && !joined && styles.actionButtonDisabled,
            ]}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
              handleAction();
            }}
            disabled={
              (isFull && !joined) ||
              joinGame.isPending ||
              leaveGame.isPending ||
              cancelGame.isPending
            }
          >
            {(joinGame.isPending || leaveGame.isPending || cancelGame.isPending) ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={styles.actionButtonContent}>
                <Text style={styles.actionButtonText}>
                  {isCreator
                    ? 'Cancel Game'
                    : joined
                      ? 'Leave Game'
                      : isFull
                        ? 'Game Full'
                        : game.price_per_player
                          ? `Join \u2022 $${game.price_per_player}`
                          : 'Join Game'}
                </Text>
                {!joined && !isFull && !isCreator && (
                  <Text style={styles.actionXpText}>+{xpReward} XP</Text>
                )}
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  heroImage: {
    width: '100%',
    height: 220,
    backgroundColor: '#E5E5EA',
  },
  heroPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 64,
  },
  content: {
    padding: 20,
  },
  xpBanner: {
    backgroundColor: '#E8F9F3',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  xpBannerText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  infoCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sportTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '600',
  },
  cancelledBanner: {
    backgroundColor: '#FFEBEE',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  cancelledText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 16,
  },
  detailText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  detailTextLink: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  detailSubtext: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.background,
    paddingTop: 16,
  },
  priceLabel: {
    fontSize: 15,
    color: Colors.light.secondaryText,
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  descriptionCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
    lineHeight: 22,
  },
  playersCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
  },
  noPlayers: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    paddingVertical: 12,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  playerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerInitial: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  playerName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
  },
  hostTag: {
    backgroundColor: '#E8F9F3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hostTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.light.card,
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  actionButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonLeave: {
    backgroundColor: '#FF3B30',
  },
  actionButtonDisabled: {
    backgroundColor: Colors.light.border,
  },
  actionButtonContent: {
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  actionXpText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
