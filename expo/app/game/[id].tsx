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
  Dimensions,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, ArrowLeft, Shield, Circle, ChevronDown, ChevronUp, Zap, Calendar, Navigation } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString, parseGameDateTime } from '@/lib/date-utils';
import { formatLabel, SKILL_COLORS as SKILL_COLORS_MAP, BALL_LABELS, displayLabel } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import CricketAvatar from '@/components/CricketAvatar';
import { supabase } from '@/lib/supabase-client';
import { Game, GameRequest } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

const FORMAT_EMOJI: Record<string, string> = {
  'T20': '🏏',
  'T10': '⚡',
  'Box Cricket': '📦',
  'Tape Ball': '🎾',
  'Net Session': '🥅',
  'Custom': '⚙️',
};

const FORMAT_GRADIENT: Record<string, [string, string]> = {
  'T20': ['#1A3A2A', '#0F1419'],
  'T10': ['#2A2A1A', '#0F1419'],
  'Box Cricket': ['#1A2A3A', '#0F1419'],
  'Tape Ball': ['#2A1A2A', '#0F1419'],
  'Net Session': ['#1A2A2A', '#0F1419'],
  'Custom': ['#2A2A2A', '#0F1419'],
};

const BALL_EMOJI: Record<string, string> = {
  'Leather': '🔴',
  'Tennis': '🟡',
  'Tape': '⚪',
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

  const formatFullDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  const getTimeUntil = (dateStr: string, timeStr: string) => {
    const gameDate = parseGameDateTime(dateStr, timeStr);
    const now = new Date();
    const diff = gameDate.getTime() - now.getTime();
    if (diff <= 0) return null;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours >= 48) {
      const days = Math.floor(hours / 24);
      return `${days} days away`;
    }
    if (hours >= 24) return 'Tomorrow';
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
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
      title = 'Leave Within 12 Hours?';
      message = 'This match starts very soon. Leaving now will:\n\n' +
        '• Reduce your reliability score by 25 points\n' +
        '• A low reliability score is visible to hosts and may affect your chances of being accepted into future matches.\n\n' +
        'Consider staying — the team is counting on you.';
      confirmLabel = 'Leave Anyway (−25)';
    } else if (hoursUntil <= 24 && hoursUntil > 0) {
      title = 'Leave Within 24 Hours?';
      message = 'This match starts within 24 hours. Leaving now will:\n\n' +
        '• Reduce your reliability score by 10 points\n' +
        '• Hosts can see your reliability score when reviewing join requests.\n\n' +
        'Try to give more notice next time.';
      confirmLabel = 'Leave Anyway (−10)';
    } else {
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
  const spotsFilled = game.spots_filled || game.current_players;
  const spotsTotal = game.spots_total || game.max_players;
  const spotsLeft = spotsTotal - spotsFilled;
  const isFull = spotsLeft <= 0;
  const fillPercent = spotsTotal > 0 ? Math.min(spotsFilled / spotsTotal, 1) : 0;
  const skillColor = SKILL_COLORS[game.skill_level] || DARK.secondaryText;
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const isPastGame = game.status === 'completed' || game.date < toLocalDateString(new Date());
  const timeUntil = !isPastGame ? getTimeUntil(game.date, game.start_time) : null;
  const gradientColors = FORMAT_GRADIENT[game.format] || FORMAT_GRADIENT['Custom'];
  const formatEmoji = FORMAT_EMOJI[game.format] || '🏏';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} />}
        stickyHeaderIndices={[0]}
      >
        {/* Floating Header */}
        <View style={styles.stickyHeader}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{formatLabel(game.format)}</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Hero Section */}
        <LinearGradient colors={gradientColors} style={styles.heroBanner}>
          {/* Large format emoji */}
          <Text style={styles.heroEmoji}>{formatEmoji}</Text>

          <Text style={styles.heroFormat}>{formatLabel(game.format)}</Text>
          {game.custom_overs && <Text style={styles.heroOvers}>{game.custom_overs} Overs</Text>}

          {/* Quick info chips */}
          <View style={styles.heroChips}>
            {game.ball_type && (
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>{BALL_EMOJI[game.ball_type] || '🏐'} {game.ball_type}</Text>
              </View>
            )}
            {game.players_per_side && (
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>{game.players_per_side}v{game.players_per_side}</Text>
              </View>
            )}
            <View style={[styles.heroChip, { borderColor: skillColor }]}>
              <Text style={[styles.heroChipText, { color: skillColor }]}>
                {(game.skill_level || 'All').charAt(0).toUpperCase() + (game.skill_level || 'all').slice(1)}
              </Text>
            </View>
          </View>

          {/* Countdown badge */}
          {timeUntil && (
            <View style={styles.countdownBadge}>
              <Zap color={DARK.green} size={14} />
              <Text style={styles.countdownText}>Starts in {timeUntil}</Text>
            </View>
          )}
        </LinearGradient>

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

          {/* Spots Progress Card */}
          <View style={styles.spotsCard}>
            <View style={styles.spotsHeader}>
              <Users color={DARK.green} size={18} />
              <Text style={styles.spotsTitle}>
                {spotsFilled} / {spotsTotal} Players
              </Text>
              {!isFull && !isPastGame && (
                <View style={styles.spotsOpenBadge}>
                  <Text style={styles.spotsOpenText}>{spotsLeft} open</Text>
                </View>
              )}
              {isFull && (
                <View style={[styles.spotsOpenBadge, { backgroundColor: DARK.orange + '20' }]}>
                  <Text style={[styles.spotsOpenText, { color: DARK.orange }]}>Full</Text>
                </View>
              )}
            </View>
            {/* Progress bar */}
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${fillPercent * 100}%`, backgroundColor: isFull ? DARK.orange : DARK.green }]} />
            </View>
          </View>

          {/* When & Where — side by side compact cards */}
          <View style={styles.whenWhereRow}>
            <View style={[styles.compactCard, { flex: 1 }]}>
              <Calendar color={DARK.green} size={18} />
              <Text style={styles.compactLabel}>When</Text>
              <Text style={styles.compactValue}>{formatDate(game.date)}</Text>
              <Text style={styles.compactSub}>{game.start_time}</Text>
            </View>
            <TouchableOpacity
              style={[styles.compactCard, { flex: 1.4 }]}
              activeOpacity={game.venue_name ? 0.7 : 1}
              onPress={() => {
                const query = game.venue_address || game.venue_name;
                if (!query) return;
                const encodedQuery = encodeURIComponent(query);
                const url = Platform.select({
                  ios: `maps://maps.apple.com/?q=${encodedQuery}`,
                  android: `geo:0,0?q=${encodedQuery}`,
                  default: `https://maps.google.com/?q=${encodedQuery}`,
                });
                Linking.openURL(url!).catch(() => {
                  // Fallback to Google Maps web
                  Linking.openURL(`https://maps.google.com/?q=${encodedQuery}`);
                });
              }}
            >
              <View style={styles.compactCardHeader}>
                <MapPin color={DARK.green} size={18} />
                {game.venue_name && <Navigation color={DARK.green} size={14} />}
              </View>
              <Text style={styles.compactLabel}>Where</Text>
              <Text style={styles.compactValue} numberOfLines={1}>{game.venue_name || 'TBD'}</Text>
              {game.venue_address && <Text style={styles.compactSub} numberOfLines={1}>{game.venue_address}</Text>}
              {game.venue_name && <Text style={styles.directionsHint}>Tap for directions</Text>}
            </TouchableOpacity>
          </View>

          {/* Host card */}
          <TouchableOpacity
            style={styles.hostCard}
            onPress={() => {
              if (game.creator_id) router.push(`/player/${game.creator_id}` as any);
            }}
            activeOpacity={0.7}
          >
            <CricketAvatar avatarId={(game as any).creator?.avatar_id} fallbackName={(game as any).creator_name} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.hostName}>{(game as any).creator_name || 'Unknown'}</Text>
              <Text style={styles.hostLabel}>Match Host</Text>
            </View>
            <ArrowLeft color={DARK.secondaryText} size={16} style={{ transform: [{ rotate: '180deg' }] }} />
          </TouchableOpacity>

          {/* Equipment Info */}
          <View style={styles.equipmentCard}>
            <Text style={styles.sectionLabel}>EQUIPMENT</Text>
            {game.equipment_provided && game.equipment_provided.length > 0 ? (
              <View style={styles.equipmentProvidedRow}>
                <Text style={styles.equipmentProvidedEmoji}>✅</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.equipmentProvidedText}>Host is sharing</Text>
                  <Text style={styles.equipmentItemsList}>{game.equipment_provided.join('  ·  ')}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.equipmentProvidedRow}>
                <Text style={styles.equipmentProvidedEmoji}>🎒</Text>
                <Text style={styles.equipmentBringText}>Bring your own gear</Text>
              </View>
            )}
          </View>

          {/* Description */}
          {game.description && (
            <View style={styles.notesCard}>
              <Text style={styles.notesLabel}>Notes from host</Text>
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.sectionLabel}>
                    JOIN REQUESTS
                  </Text>
                  {pendingRequests.length > 0 && (
                    <View style={styles.pendingCountBadge}>
                      <Text style={styles.pendingCountText}>{pendingRequests.length}</Text>
                    </View>
                  )}
                </View>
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
            <Text style={styles.sectionLabel}>SQUAD ({participants.length})</Text>
            {participants.length === 0 ? (
              <View style={styles.emptyPlayersContainer}>
                <Text style={styles.emptyPlayersEmoji}>👥</Text>
                <Text style={styles.noPlayers}>No players yet — be the first to join</Text>
              </View>
            ) : (
              participants.map((p: any, index: number) => (
                <TouchableOpacity
                  key={p.id || index}
                  style={[styles.playerRow, index < participants.length - 1 && styles.playerRowBorder]}
                  onPress={() => {
                    if (p.user_id) router.push(`/player/${p.user_id}` as any);
                  }}
                  activeOpacity={0.7}
                >
                  <CricketAvatar avatarId={p.user?.avatar_id} fallbackName={p.user?.name} size={40} />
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
                </TouchableOpacity>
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
  stickyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: DARK.bg + 'F0',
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
  // Hero
  heroBanner: {
    paddingTop: 20,
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  heroFormat: {
    fontSize: 30,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroOvers: {
    fontSize: 17,
    fontWeight: '600',
    color: DARK.green,
    marginBottom: 14,
  },
  heroChips: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  heroChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    backgroundColor: DARK.card + '80',
  },
  heroChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.text,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DARK.green + '15',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DARK.green + '30',
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.green,
  },
  content: {
    padding: 16,
  },
  // Status banners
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
  // Spots progress
  spotsCard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  spotsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  spotsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK.text,
    flex: 1,
  },
  spotsOpenBadge: {
    backgroundColor: DARK.green + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotsOpenText: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.green,
  },
  progressTrack: {
    height: 6,
    backgroundColor: DARK.bg,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  // When & Where
  whenWhereRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  compactCard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    gap: 4,
  },
  compactLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
  },
  compactValue: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK.text,
  },
  compactSub: {
    fontSize: 13,
    color: DARK.secondaryText,
  },
  compactCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  directionsHint: {
    fontSize: 11,
    fontWeight: '600',
    color: DARK.green,
    marginTop: 4,
  },
  // Host
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  hostName: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.text,
  },
  hostLabel: {
    fontSize: 12,
    color: DARK.green,
    fontWeight: '600',
    marginTop: 1,
  },
  // Equipment
  equipmentCard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  equipmentProvidedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  equipmentProvidedEmoji: {
    fontSize: 22,
  },
  equipmentProvidedText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.green,
  },
  equipmentItemsList: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  equipmentBringText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  // Notes
  notesCard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DARK.secondaryText,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 15,
    color: DARK.text,
    lineHeight: 22,
  },
  // Generic info card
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
  // Join requests (host)
  requestsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pendingCountBadge: {
    backgroundColor: DARK.green,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#000',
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
    paddingVertical: 10,
    gap: 12,
  },
  playerRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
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
  emptyPlayersContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emptyPlayersEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  noPlayers: {
    fontSize: 14,
    color: DARK.secondaryText,
    textAlign: 'center',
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
