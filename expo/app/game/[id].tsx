import { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, ArrowLeft, Shield, Circle, ChevronDown, ChevronUp } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString, parseGameDateTime } from '@/lib/date-utils';
import { formatLabel, SKILL_COLORS as SKILL_COLORS_MAP, BALL_LABELS, displayLabel } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import CricketAvatar from '@/components/CricketAvatar';
import { supabase } from '@/lib/supabase-client';
import { Game, GameRequest } from '@/types';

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

const SKILL_COLORS: Record<string, string> = {
  beginner: '#00D084',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
  all: '#8E8E93',
};

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isSignedIn } = useUser();
  const { requestToJoin, handleRequest, leaveGame, cancelGame, isGameJoined, isGameCreator, refreshGames } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [game, setGame] = useState<Game | null>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [requests, setRequests] = useState<GameRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [showRequestInput, setShowRequestInput] = useState(false);
  const [myRequestStatus, setMyRequestStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');
  const [showRequests, setShowRequests] = useState(true);

  const fetchGame = useCallback(async () => {
    if (!id) return;

    try {
      // Fetch game with creator name
      const { data: gameData, error: gameError } = await supabase
        .from('games')
        .select('*, creator:users!games_creator_id_fkey(name, avatar_id)')
        .eq('id', id)
        .maybeSingle();

      if (gameError) throw gameError;
      if (!gameData) {
        // Game was deleted or doesn't exist
        setGame(null);
        setLoading(false);
        return;
      }

      const gameWithCreator = {
        ...gameData,
        creator_name: gameData.creator?.name || 'Unknown',
      };
      setGame(gameWithCreator as Game);

      // Fetch participants with user info
      const { data: parts, error: partsError } = await supabase
        .from('game_participants')
        .select('*, user:users(name, avatar_id, primary_role, batting_position, bowling_type)')
        .eq('game_id', id);

      if (!partsError && parts) {
        setParticipants(parts);
      }

      // Fetch join requests (with user info) - for host view
      if (user?.id && gameData.creator_id === user.id) {
        const { data: reqs, error: reqsError } = await supabase
          .from('game_requests')
          .select('*, user:users(name, avatar_id, primary_role, batting_position, bowling_type, reliability_score, games_played)')
          .eq('game_id', id)
          .order('created_at', { ascending: false });

        if (!reqsError && reqs) {
          setRequests(reqs as GameRequest[]);
        }
      }

      // Check my request status
      if (user?.id && gameData.creator_id !== user.id) {
        const { data: myReq } = await supabase
          .from('game_requests')
          .select('status')
          .eq('game_id', id)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (myReq) {
          setMyRequestStatus(myReq.status as any);
        } else {
          setMyRequestStatus('none');
        }
      }
    } catch (error) {
      console.warn('Failed to fetch game:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, user?.id]);

  useEffect(() => {
    fetchGame();
  }, [fetchGame]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGame();
  };

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleRequestToJoin = async () => {
    if (!isSignedIn) {
      showAlert('Sign In Required', 'Please sign in to request to join games', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth' as any) },
      ]);
      return;
    }

    try {
      await requestToJoin.mutateAsync({ gameId: game!.id, message: requestMessage || undefined });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setMyRequestStatus('pending');
      setShowRequestInput(false);
      setRequestMessage('');
      showAlert('Request Sent', 'The host will review your request.');
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to send request');
    }
  };

  const handleApproveReject = async (req: GameRequest, action: 'approved' | 'rejected') => {
    try {
      await handleRequest.mutateAsync({
        requestId: req.id,
        gameId: game!.id,
        userId: req.user_id,
        action,
      });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      fetchGame(); // Refresh
    } catch (e: any) {
      showAlert('Error', e.message || `Failed to ${action === 'approved' ? 'approve' : 'reject'} request`);
    }
  };

  const handleLeave = () => {
    const gameDateTime = parseGameDateTime(game!.date, game!.start_time);
    const hoursUntil = (gameDateTime.getTime() - Date.now()) / (1000 * 60 * 60);

    let title: string;
    let message: string;
    let confirmLabel: string;

    if (hoursUntil <= 12 && hoursUntil > 0) {
      // Critical window — severe penalty
      title = 'Leave Within 12 Hours?';
      message = 'This match starts very soon. Leaving now will:\n\n' +
        '• Reduce your reliability score by 25 points\n' +
        '• A low reliability score is visible to hosts and may affect your chances of being accepted into future matches.\n\n' +
        'Consider staying — the team is counting on you.';
      confirmLabel = 'Leave Anyway (−25)';
    } else if (hoursUntil <= 24 && hoursUntil > 0) {
      // Warning window — moderate penalty
      title = 'Leave Within 24 Hours?';
      message = 'This match starts within 24 hours. Leaving now will:\n\n' +
        '• Reduce your reliability score by 10 points\n' +
        '• Hosts can see your reliability score when reviewing join requests.\n\n' +
        'Try to give more notice next time.';
      confirmLabel = 'Leave Anyway (−10)';
    } else {
      // Free window — no penalty
      title = 'Leave Match?';
      message = 'Are you sure you want to leave this match? The spot will be opened for others.';
      confirmLabel = 'Leave';
    }

    showAlert(title, message, [
      { text: 'Stay', style: 'cancel' },
      {
        text: confirmLabel,
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveGame.mutateAsync(game!.id);
            safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
            fetchGame();
            refreshGames();
          } catch (e: any) {
            showAlert('Error', e.message || 'Failed to leave');
          }
        },
      },
    ]);
  };

  const handleCancel = () => {
    showAlert('Cancel Match?', 'This will cancel the match for all players.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Match',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelGame.mutateAsync(game!.id);
            safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
            router.back();
          } catch (e: any) {
            showAlert('Error', e.message || 'Failed to cancel');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={DARK.green} />
          <Text style={styles.loadingText}>Loading match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!game) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Match Details</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>🏏</Text>
          <Text style={[styles.loadingText, { color: DARK.text, fontSize: 18, fontWeight: '700' }]}>Match Not Found</Text>
          <Text style={[styles.loadingText, { marginTop: 4 }]}>This match may have been removed.</Text>
          <TouchableOpacity
            style={{ backgroundColor: DARK.green, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 20 }}
            onPress={() => router.back()}
          >
            <Text style={{ color: '#000', fontSize: 15, fontWeight: '700' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const joined = isGameJoined(game.id);
  const isCreator = isGameCreator(game.id);
  const spotsLeft = (game.spots_total || game.max_players) - (game.spots_filled || game.current_players);
  const isFull = spotsLeft <= 0;
  const skillColor = SKILL_COLORS[game.skill_level] || DARK.secondaryText;
  const pendingRequests = requests.filter(r => r.status === 'pending');

  // Determine if the game is in the past (completed or date has passed)
  const isPastGame = game.status === 'completed' || game.date < toLocalDateString(new Date());

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Match Details</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} />}
      >
        {/* Cricket Hero Banner */}
        <View style={styles.heroBanner}>
          <Text style={styles.heroFormat}>{formatLabel(game.format)}</Text>
          {game.custom_overs && <Text style={styles.heroOvers}>{game.custom_overs} Overs</Text>}
          <View style={[styles.skillBadge, { borderColor: skillColor }]}>
            <Text style={[styles.skillText, { color: skillColor }]}>
              {(game.skill_level || 'All').charAt(0).toUpperCase() + (game.skill_level || 'all').slice(1)} Level
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* Status Banner */}
          {game.status === 'cancelled' && (
            <View style={styles.cancelledBanner}>
              <Text style={styles.cancelledText}>This match has been cancelled</Text>
            </View>
          )}
          {isPastGame && game.status !== 'cancelled' && (
            <View style={styles.completedBanner}>
              <Text style={styles.completedText}>Match Completed</Text>
            </View>
          )}

          {/* Match Info Card */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionLabel}>MATCH INFO</Text>

            <View style={styles.detailRow}>
              <MapPin color={DARK.green} size={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.detailText}>{game.venue_name || 'TBD'}</Text>
                {game.venue_address && <Text style={styles.detailSubtext}>{game.venue_address}</Text>}
              </View>
            </View>

            <View style={styles.detailRow}>
              <Clock color={DARK.green} size={18} />
              <View>
                <Text style={styles.detailText}>{formatDate(game.date)}</Text>
                <Text style={styles.detailSubtext}>{game.start_time} – {game.end_time}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Users color={DARK.green} size={18} />
              <View>
                <Text style={styles.detailText}>
                  {game.spots_filled || game.current_players} / {game.spots_total || game.max_players} players
                </Text>
                <Text style={styles.detailSubtext}>
                  {game.players_per_side ? `${game.players_per_side}v${game.players_per_side}` : ''}
                  {game.players_per_side && spotsLeft > 0 ? ' · ' : ''}
                  {isFull ? 'Match is full' : `${spotsLeft} spots open`}
                </Text>
              </View>
            </View>

            {/* Hosted by */}
            <View style={styles.detailRow}>
              <Shield color={DARK.green} size={18} />
              <Text style={styles.detailText}>Hosted by {(game as any).creator_name || 'Unknown'}</Text>
            </View>
          </View>

          {/* Cricket Details Card */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionLabel}>CRICKET DETAILS</Text>

            <View style={styles.cricketGrid}>
              <View style={styles.cricketItem}>
                <Text style={styles.cricketItemLabel}>Format</Text>
                <Text style={styles.cricketItemValue}>{formatLabel(game.format)}</Text>
              </View>
              {game.custom_overs && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Overs</Text>
                  <Text style={styles.cricketItemValue}>{game.custom_overs}</Text>
                </View>
              )}
              {game.ball_type && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Ball</Text>
                  <Text style={styles.cricketItemValue}>
                    {displayLabel(game.ball_type, BALL_LABELS)}
                  </Text>
                </View>
              )}
              {game.players_per_side && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Per Side</Text>
                  <Text style={styles.cricketItemValue}>{game.players_per_side}</Text>
                </View>
              )}
            </View>

            {game.equipment_provided && game.equipment_provided.length > 0 && (
              <View style={styles.equipmentBadge}>
                <Text style={styles.equipmentText}>
                  🏏 Host sharing: {game.equipment_provided.join(', ')}
                </Text>
              </View>
            )}
          </View>

          {/* Description */}
          {game.description && (
            <View style={styles.infoCard}>
              <Text style={styles.sectionLabel}>NOTES</Text>
              <Text style={styles.descriptionText}>{game.description}</Text>
            </View>
          )}

          {/* Join Requests (Host Only) */}
          {isCreator && requests.length > 0 && (
            <View style={styles.infoCard}>
              <TouchableOpacity
                style={styles.requestsHeader}
                onPress={() => setShowRequests(!showRequests)}
              >
                <Text style={styles.sectionLabel}>
                  JOIN REQUESTS {pendingRequests.length > 0 && `(${pendingRequests.length} pending)`}
                </Text>
                {showRequests ? (
                  <ChevronUp color={DARK.secondaryText} size={18} />
                ) : (
                  <ChevronDown color={DARK.secondaryText} size={18} />
                )}
              </TouchableOpacity>

              {showRequests && requests.map((req) => (
                <View key={req.id} style={styles.requestRow}>
                  <View style={styles.requestInfo}>
                    <CricketAvatar avatarId={(req as any).user?.avatar_id} fallbackName={(req as any).user?.name} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestName}>{(req as any).user?.name || 'Player'}</Text>
                      <View style={styles.requestMetaRow}>
                        <Text style={styles.requestDetail}>
                          {(req as any).user?.primary_role || 'Player'}
                          {(req as any).user?.games_played ? ` · ${(req as any).user.games_played} games` : ''}
                        </Text>
                        {(() => {
                          const score = (req as any).user?.reliability_score ?? 100;
                          const scoreColor = score >= 80 ? DARK.green : score >= 50 ? DARK.orange : DARK.red;
                          return (
                            <View style={[styles.reliabilityTag, { borderColor: scoreColor }]}>
                              <Shield color={scoreColor} size={11} />
                              <Text style={[styles.reliabilityTagText, { color: scoreColor }]}>{score}%</Text>
                            </View>
                          );
                        })()}
                      </View>
                      {(() => {
                        const score = (req as any).user?.reliability_score ?? 100;
                        if (score < 50) {
                          return <Text style={styles.reliabilityWarning}>Low reliability — this player has a history of late cancellations</Text>;
                        }
                        return null;
                      })()}
                      {req.message && <Text style={styles.requestMessage}>"{req.message}"</Text>}
                    </View>
                  </View>

                  {req.status === 'pending' ? (
                    <View style={styles.requestActions}>
                      <TouchableOpacity
                        style={styles.approveBtn}
                        onPress={() => handleApproveReject(req, 'approved')}
                      >
                        <Text style={styles.approveBtnText}>Accept</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => handleApproveReject(req, 'rejected')}
                      >
                        <Text style={styles.rejectBtnText}>Decline</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: req.status === 'approved' ? DARK.green + '20' : DARK.red + '20' }
                    ]}>
                      <Text style={[
                        styles.statusBadgeText,
                        { color: req.status === 'approved' ? DARK.green : DARK.red }
                      ]}>
                        {req.status === 'approved' ? 'Accepted' : 'Declined'}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Players List */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionLabel}>PLAYERS ({participants.length})</Text>
            {participants.length === 0 ? (
              <Text style={styles.noPlayers}>No players yet — be the first to join</Text>
            ) : (
              participants.map((p: any, index: number) => (
                <View key={p.id || index} style={styles.playerRow}>
                  <CricketAvatar avatarId={p.user?.avatar_id} fallbackName={p.user?.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{p.user?.name || 'Player'}</Text>
                    <Text style={styles.playerRole}>
                      {p.user?.primary_role || 'Player'}
                      {p.user?.batting_position ? ` · ${p.user.batting_position}` : ''}
                    </Text>
                  </View>
                  {p.user_id === game.creator_id && (
                    <View style={styles.hostTag}>
                      <Text style={styles.hostTagText}>Host</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>

          {/* Request to Join Input */}
          {showRequestInput && (
            <View style={styles.infoCard}>
              <Text style={styles.sectionLabel}>REQUEST TO JOIN</Text>
              <TextInput
                style={styles.messageInput}
                placeholder="Add a message (optional)"
                placeholderTextColor={DARK.secondaryText}
                value={requestMessage}
                onChangeText={setRequestMessage}
                multiline
                maxLength={200}
              />
              <View style={styles.requestInputActions}>
                <TouchableOpacity
                  style={styles.cancelRequestBtn}
                  onPress={() => { setShowRequestInput(false); setRequestMessage(''); }}
                >
                  <Text style={styles.cancelRequestBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sendRequestBtn}
                  onPress={handleRequestToJoin}
                  disabled={requestToJoin.isPending}
                >
                  {requestToJoin.isPending ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.sendRequestBtnText}>Send Request</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      {game.status !== 'cancelled' && !isPastGame && (
        <View style={styles.bottomBar}>
          {isCreator ? (
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
              <Text style={styles.cancelButtonText}>Cancel Match</Text>
            </TouchableOpacity>
          ) : joined ? (
            <TouchableOpacity style={styles.leaveButton} onPress={handleLeave}>
              <Text style={styles.leaveButtonText}>Leave Match</Text>
            </TouchableOpacity>
          ) : myRequestStatus === 'pending' ? (
            <View style={styles.pendingButton}>
              <Circle color={DARK.orange} size={16} fill={DARK.orange} />
              <Text style={styles.pendingButtonText}>Request Pending</Text>
            </View>
          ) : myRequestStatus === 'rejected' ? (
            <View style={styles.rejectedButton}>
              <Text style={styles.rejectedButtonText}>Request Declined</Text>
            </View>
          ) : isFull ? (
            <View style={styles.fullButton}>
              <Text style={styles.fullButtonText}>Match Full</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.joinButton}
              onPress={() => setShowRequestInput(true)}
            >
              <Text style={styles.joinButtonText}>Request to Join</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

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
  heroBanner: {
    backgroundColor: DARK.card,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  heroFormat: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    marginBottom: 4,
  },
  heroOvers: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.green,
    marginBottom: 12,
  },
  skillBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  skillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  cancelledBanner: {
    backgroundColor: DARK.red + '20',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  cancelledText: {
    color: DARK.red,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  completedBanner: {
    backgroundColor: DARK.green + '20',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  completedText: {
    color: DARK.green,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  detailText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  detailSubtext: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  cricketGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  cricketItem: {
    backgroundColor: DARK.bg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: '45%',
    flex: 1,
  },
  cricketItemLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DARK.secondaryText,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cricketItemValue: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK.text,
  },
  equipmentBadge: {
    backgroundColor: DARK.green + '15',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  equipmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.green,
  },
  descriptionText: {
    fontSize: 15,
    color: DARK.secondaryText,
    lineHeight: 22,
  },
  // Join requests (host)
  requestsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  requestInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },

  requestName: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  requestMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  requestDetail: {
    fontSize: 13,
    color: DARK.secondaryText,
  },
  reliabilityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  reliabilityTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  reliabilityWarning: {
    fontSize: 12,
    color: DARK.red,
    fontWeight: '500',
    marginTop: 4,
  },
  requestMessage: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontStyle: 'italic',
    marginTop: 4,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 10,
    marginLeft: 52,
  },
  approveBtn: {
    backgroundColor: DARK.green,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  approveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  rejectBtn: {
    backgroundColor: DARK.red + '20',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  rejectBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.red,
  },
  statusBadge: {
    marginLeft: 52,
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Players
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },

  playerName: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  playerRole: {
    fontSize: 12,
    color: DARK.secondaryText,
    marginTop: 1,
  },
  noPlayers: {
    fontSize: 14,
    color: DARK.secondaryText,
    textAlign: 'center',
    paddingVertical: 12,
  },
  hostTag: {
    backgroundColor: DARK.green + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hostTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.green,
  },
  // Request input
  messageInput: {
    backgroundColor: DARK.bg,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: DARK.text,
    minHeight: 60,
    textAlignVertical: 'top',
    letterSpacing: 0,
    marginBottom: 12,
  },
  requestInputActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  cancelRequestBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelRequestBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  sendRequestBtn: {
    backgroundColor: DARK.green,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sendRequestBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000',
  },
  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: DARK.card,
    padding: 16,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  joinButton: {
    backgroundColor: DARK.green,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '700',
  },
  leaveButton: {
    backgroundColor: DARK.red + '20',
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.red,
  },
  leaveButtonText: {
    color: DARK.red,
    fontSize: 17,
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: DARK.red + '20',
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.red,
  },
  cancelButtonText: {
    color: DARK.red,
    fontSize: 17,
    fontWeight: '700',
  },
  pendingButton: {
    backgroundColor: DARK.orange + '20',
    borderRadius: 14,
    height: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: DARK.orange,
  },
  pendingButtonText: {
    color: DARK.orange,
    fontSize: 17,
    fontWeight: '700',
  },
  rejectedButton: {
    backgroundColor: DARK.red + '10',
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectedButtonText: {
    color: DARK.secondaryText,
    fontSize: 17,
    fontWeight: '600',
  },
  fullButton: {
    backgroundColor: DARK.cardBorder,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullButtonText: {
    color: DARK.secondaryText,
    fontSize: 17,
    fontWeight: '600',
  },
});
