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
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { ChevronLeft, Users, Shield, ChevronDown, ChevronUp, Clock, Navigation, ChevronRight, CalendarPlus, MapPin, Circle } from 'lucide-react-native';
import * as Calendar from 'expo-calendar';
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString, parseGameDateTime } from '@/lib/date-utils';
import { formatLabel, BALL_LABELS, displayLabel, SKILL_LABELS } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import CricketAvatar from '@/components/CricketAvatar';
import { supabase } from '@/lib/supabase-client';
import { Game, GameRequest } from '@/types';
import { Colors, Typography, Spacing, Layout, CommonStyles, Shadows } from '@/lib/design-system';

const SKILL_COLORS: Record<string, string> = {
  beginner: '#30D158',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
  all: Colors.secondaryLabel,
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
      const { data: gameData, error: gameError } = await supabase
        .from('games')
        .select('*, creator:users!games_creator_id_fkey(name, avatar_id)')
        .eq('id', id)
        .maybeSingle();

      if (gameError) throw gameError;
      if (!gameData) { setGame(null); setLoading(false); return; }

      setGame({ ...gameData, creator_name: gameData.creator?.name || 'Unknown' } as Game);

      const { data: parts, error: partsError } = await supabase
        .from('game_participants')
        .select('*, user:users(name, avatar_id, primary_role, batting_position, bowling_type)')
        .eq('game_id', id);
      if (!partsError && parts) setParticipants(parts);

      if (user?.id && gameData.creator_id === user.id) {
        const { data: reqs, error: reqsError } = await supabase
          .from('game_requests')
          .select('*, user:users(name, avatar_id, primary_role, batting_position, bowling_type, reliability_score, games_played)')
          .eq('game_id', id)
          .order('created_at', { ascending: false });
        if (!reqsError && reqs) setRequests(reqs as GameRequest[]);
      }

      if (user?.id && gameData.creator_id !== user.id) {
        const { data: myReq } = await supabase
          .from('game_requests')
          .select('status')
          .eq('game_id', id)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        setMyRequestStatus(myReq ? (myReq.status as any) : 'none');
      }
    } catch (error) {
      console.warn('Failed to fetch game:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, user?.id]);

  useEffect(() => { fetchGame(); }, [fetchGame]);

  const onRefresh = () => { setRefreshing(true); fetchGame(); };

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  };

  const getTimeUntil = (dateStr: string, timeStr: string) => {
    const gameDate = parseGameDateTime(dateStr, timeStr);
    const diff = gameDate.getTime() - Date.now();
    if (diff <= 0) return null;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours >= 48) return `in ${Math.floor(hours / 24)}d`;
    if (hours > 0) return `in ${hours}h ${minutes}m`;
    return `in ${minutes}m`;
  };

  const addToCalendar = async () => {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') {
        showAlert('Permission Needed', 'Calendar access is required to add this match to your calendar.');
        return;
      }

      const gameDate = parseGameDateTime(game!.date, game!.start_time);
      const endDate = new Date(gameDate.getTime() + 3 * 60 * 60 * 1000);

      let calendarId: string | undefined;
      if (Platform.OS === 'ios') {
        const defaultCal = await Calendar.getDefaultCalendarAsync();
        calendarId = defaultCal.id;
      } else {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const writeable = calendars.find(c => c.allowsModifications);
        calendarId = writeable?.id;
      }

      if (!calendarId) {
        showAlert('Error', 'No writable calendar found on this device.');
        return;
      }

      const title = `${formatLabel(game!.format)} Cricket Match`;
      const location = game!.venue_address || game!.venue_name || '';
      const notes = [
        game!.players_per_side ? `${game!.players_per_side}v${game!.players_per_side}` : '',
        game!.ball_type ? `Ball: ${BALL_LABELS[game!.ball_type] || game!.ball_type}` : '',
        game!.description || '',
      ].filter(Boolean).join('\n');

      await Calendar.createEventAsync(calendarId, {
        title,
        startDate: gameDate,
        endDate,
        location,
        notes,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });

      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Added to Calendar', `"${title}" has been added to your calendar.`);
    } catch (e: any) {
      console.warn('Calendar error:', e);
      showAlert('Error', 'Failed to add event to calendar.');
    }
  };

  const openMaps = () => {
    const query = game?.venue_address || game?.venue_name;
    if (!query) return;
    const encoded = encodeURIComponent(query);
    const url = Platform.select({
      ios: `maps://maps.apple.com/?q=${encoded}`,
      android: `geo:0,0?q=${encoded}`,
      default: `https://maps.google.com/?q=${encoded}`,
    });
    Linking.openURL(url!).catch(() => Linking.openURL(`https://maps.google.com/?q=${encoded}`));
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
      await handleRequest.mutateAsync({ requestId: req.id, gameId: game!.id, userId: req.user_id, action });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      fetchGame();
    } catch (e: any) {
      showAlert('Error', e.message || `Failed to ${action === 'approved' ? 'approve' : 'reject'} request`);
    }
  };

  const handleLeave = () => {
    const gameDateTime = parseGameDateTime(game!.date, game!.start_time);
    const hoursUntil = (gameDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    let title: string, message: string, confirmLabel: string;

    if (hoursUntil <= 12 && hoursUntil > 0) {
      title = 'Leave Within 12 Hours?';
      message = 'This match starts very soon. Leaving now will:\n\n• Reduce your reliability score by 25 points\n• A low reliability score is visible to hosts and may affect your chances of being accepted into future matches.\n\nConsider staying — the team is counting on you.';
      confirmLabel = 'Leave Anyway (−25)';
    } else if (hoursUntil <= 24 && hoursUntil > 0) {
      title = 'Leave Within 24 Hours?';
      message = 'This match starts within 24 hours. Leaving now will:\n\n• Reduce your reliability score by 10 points\n• Hosts can see your reliability score when reviewing join requests.\n\nTry to give more notice next time.';
      confirmLabel = 'Leave Anyway (−10)';
    } else {
      title = 'Leave Match?';
      message = 'Are you sure you want to leave this match? The spot will be opened for others.';
      confirmLabel = 'Leave';
    }

    showAlert(title, message, [
      { text: 'Stay', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: async () => {
        try {
          await leaveGame.mutateAsync(game!.id);
          safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
          fetchGame(); refreshGames();
        } catch (e: any) { showAlert('Error', e.message || 'Failed to leave'); }
      }},
    ]);
  };

  const handleCancel = () => {
    showAlert('Cancel Match?', 'This will cancel the match for all players.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel Match', style: 'destructive', onPress: async () => {
        try {
          await cancelGame.mutateAsync(game!.id);
          safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
          router.back();
        } catch (e: any) { showAlert('Error', e.message || 'Failed to cancel'); }
      }},
    ]);
  };

  // --- Loading / Not Found ---
  if (loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.tint} />
          <Text style={styles.loadingText}>Loading match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!game) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft color={Colors.tint} size={28} />
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>🏏</Text>
          <Text style={[styles.emptyTitle]}>Match Not Found</Text>
          <Text style={styles.loadingText}>This match may have been removed.</Text>
          <TouchableOpacity style={[CommonStyles.primaryButton, { paddingHorizontal: 24, marginTop: 20, height: 44 }]} onPress={() => router.back()}>
            <Text style={CommonStyles.primaryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // --- Computed values ---
  const joined = isGameJoined(game.id);
  const isCreator = isGameCreator(game.id);
  const spotsFilled = game.spots_filled || game.current_players;
  const spotsTotal = game.spots_total || game.max_players;
  const spotsLeft = spotsTotal - spotsFilled;
  const isFull = spotsLeft <= 0;
  const fillPercent = spotsTotal > 0 ? Math.min(spotsFilled / spotsTotal, 1) : 0;
  const skillColor = SKILL_COLORS[game.skill_level] || Colors.secondaryLabel;
  const skillLabel = SKILL_LABELS[game.skill_level] || 'All Levels';
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const isPastGame = game.status === 'completed' || game.date < toLocalDateString(new Date());
  const timeUntil = !isPastGame ? getTimeUntil(game.date, game.start_time) : null;
  const ballLabel = BALL_LABELS[game.ball_type] || game.ball_type || '';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.tint} />}
      >
        {/* Nav bar — standard Apple back + countdown */}
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft color={Colors.tint} size={28} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          {timeUntil && (
            <View style={styles.countdownPill}>
              <Text style={styles.countdownText}>{timeUntil}</Text>
            </View>
          )}
        </View>

        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text style={styles.largeTitle}>{formatLabel(game.format)}</Text>
          <Text style={styles.titleMeta}>
            {game.custom_overs ? `${game.custom_overs} Overs` : ''}
            {game.custom_overs && game.players_per_side ? '  ·  ' : ''}
            {game.players_per_side ? `${game.players_per_side}v${game.players_per_side}` : ''}
          </Text>

          {/* Subtle tags */}
          <View style={styles.tagRow}>
            {ballLabel ? (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{ballLabel}</Text>
              </View>
            ) : null}
            <View style={styles.tag}>
              <Text style={[styles.tagText, { color: skillColor }]}>{skillLabel}</Text>
            </View>
          </View>

          {/* Status banners */}
          {game.status === 'cancelled' && (
            <View style={[styles.statusBanner, { backgroundColor: 'rgba(255, 69, 58, 0.12)' }]}>
              <Text style={[styles.statusBannerText, { color: Colors.red }]}>Cancelled</Text>
            </View>
          )}
          {isPastGame && game.status !== 'cancelled' && (
            <View style={[styles.statusBanner, { backgroundColor: Colors.tintMuted }]}>
              <Text style={[styles.statusBannerText, { color: Colors.tint }]}>Completed</Text>
            </View>
          )}
        </View>

        {/* ── When & Where — Grouped Section ── */}
        <Text style={CommonStyles.sectionHeader}>When & Where</Text>
        <View style={styles.groupedSection}>
          {/* Date & Time */}
          <View style={styles.groupedRow}>
            <Clock color={Colors.secondaryLabel} size={18} />
            <Text style={styles.rowLabel}>{formatDate(game.date)}  ·  {game.start_time}</Text>
            <View style={{ flex: 1 }} />
            {!isPastGame && (
              <TouchableOpacity onPress={addToCalendar} activeOpacity={0.6}>
                <CalendarPlus color={Colors.tint} size={20} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.rowSeparator} />
          {/* Venue */}
          <TouchableOpacity
            style={styles.groupedRow}
            activeOpacity={game.venue_name ? 0.6 : 1}
            onPress={game.venue_name ? openMaps : undefined}
          >
            <MapPin color={Colors.secondaryLabel} size={18} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{game.venue_name || 'Venue TBD'}</Text>
              {game.venue_address ? <Text style={styles.rowDetail}>{game.venue_address}</Text> : null}
            </View>
            {game.venue_name && <Navigation color={Colors.tint} size={16} />}
          </TouchableOpacity>
        </View>

        {/* ── Players — Grouped Section ── */}
        <Text style={CommonStyles.sectionHeader}>Players</Text>
        <View style={styles.groupedSection}>
          <View style={styles.groupedRow}>
            <Users color={isPastGame ? Colors.secondaryLabel : Colors.tint} size={18} />
            <Text style={styles.rowLabel}>
              {isPastGame ? `${spotsFilled} players` : `${spotsFilled} of ${spotsTotal} joined`}
            </Text>
            <View style={{ flex: 1 }} />
            {!isPastGame && (
              <Text style={[styles.rowDetail, { color: isFull ? Colors.orange : Colors.tint }]}>
                {isFull ? 'Full' : `${spotsLeft} open`}
              </Text>
            )}
          </View>
          {!isPastGame && (
            <>
              <View style={styles.rowSeparator} />
              <View style={[styles.groupedRow, { paddingVertical: 8 }]}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${fillPercent * 100}%`, backgroundColor: isFull ? Colors.orange : Colors.tint }]} />
                </View>
              </View>
            </>
          )}
        </View>

        {/* ── Host — Grouped Section ── */}
        <Text style={CommonStyles.sectionHeader}>Host</Text>
        <View style={styles.groupedSection}>
          <TouchableOpacity
            style={styles.groupedRow}
            onPress={() => { if (game.creator_id) router.push(`/player/${game.creator_id}` as any); }}
            activeOpacity={0.6}
          >
            <CricketAvatar avatarId={(game as any).creator?.avatar_id} fallbackName={(game as any).creator_name} size={36} />
            <Text style={[styles.rowLabel, { marginLeft: 4 }]}>{(game as any).creator_name || 'Unknown'}</Text>
            <View style={{ flex: 1 }} />
            <ChevronRight color={Colors.tertiaryLabel} size={18} />
          </TouchableOpacity>
        </View>

        {/* ── Equipment — Grouped Section ── */}
        <Text style={CommonStyles.sectionHeader}>Equipment</Text>
        <View style={styles.groupedSection}>
          {game.equipment_provided && game.equipment_provided.length > 0 ? (
            <View style={styles.groupedRow}>
              <Text style={{ fontSize: 18 }}>✅</Text>
              <View style={{ flex: 1, marginLeft: 4 }}>
                <Text style={styles.rowLabel}>Host is sharing</Text>
                <Text style={styles.rowDetail}>{game.equipment_provided.join('  ·  ')}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.groupedRow}>
              <Text style={{ fontSize: 18 }}>🎒</Text>
              <Text style={[styles.rowLabel, { marginLeft: 4 }]}>Bring your own gear</Text>
            </View>
          )}
        </View>

        {/* ── Notes ── */}
        {game.description ? (
          <>
            <Text style={CommonStyles.sectionHeader}>Notes</Text>
            <View style={styles.groupedSection}>
              <View style={styles.groupedRow}>
                <Text style={[styles.rowDetail, { flex: 1, lineHeight: 20 }]}>{game.description}</Text>
              </View>
            </View>
          </>
        ) : null}

        {/* ── Join Requests (Host) ── */}
        {isCreator && requests.length > 0 && (
          <>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Layout.screenPadding, paddingTop: Spacing.xxl, paddingBottom: Spacing.sm }}
              onPress={() => setShowRequests(!showRequests)}
            >
              <Text style={[CommonStyles.sectionHeader, { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 }]}>
                Requests{pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
              </Text>
              {showRequests ? <ChevronUp color={Colors.secondaryLabel} size={18} /> : <ChevronDown color={Colors.secondaryLabel} size={18} />}
            </TouchableOpacity>

            {showRequests && (
              <View style={styles.groupedSection}>
                {requests.map((req, i) => {
                  const reqUser = (req as any).user;
                  const score = reqUser?.reliability_score ?? 100;
                  const scoreColor = score >= 80 ? Colors.tint : score >= 50 ? Colors.orange : Colors.red;
                  return (
                    <View key={req.id}>
                      {i > 0 && <View style={styles.rowSeparator} />}
                      <View style={[styles.groupedRow, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <CricketAvatar avatarId={reqUser?.avatar_id} fallbackName={reqUser?.name} size={36} />
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Text style={styles.rowLabel}>{reqUser?.name || 'Player'}</Text>
                              <View style={[styles.reliabilityBadge, { borderColor: scoreColor }]}>
                                <Shield color={scoreColor} size={10} />
                                <Text style={[styles.reliabilityText, { color: scoreColor }]}>{score}%</Text>
                              </View>
                            </View>
                            <Text style={styles.rowDetail}>
                              {reqUser?.primary_role || 'Player'}
                              {reqUser?.games_played ? ` · ${reqUser.games_played} games` : ''}
                            </Text>
                            {score < 50 && <Text style={{ ...Typography.caption1, color: Colors.red, marginTop: 2 }}>Low reliability — history of late cancellations</Text>}
                            {req.message && <Text style={{ ...Typography.footnote, color: Colors.secondaryLabel, fontStyle: 'italic', marginTop: 4 }}>"{req.message}"</Text>}
                          </View>
                        </View>
                        {req.status === 'pending' ? (
                          <View style={{ flexDirection: 'row', gap: 10, paddingLeft: 46 }}>
                            <TouchableOpacity style={styles.acceptBtn} onPress={() => handleApproveReject(req, 'approved')}>
                              <Text style={styles.acceptBtnText}>Accept</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.declineBtn} onPress={() => handleApproveReject(req, 'rejected')}>
                              <Text style={styles.declineBtnText}>Decline</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <View style={[styles.statusPill, { backgroundColor: req.status === 'approved' ? Colors.tintMuted : 'rgba(255, 69, 58, 0.12)', marginLeft: 46, alignSelf: 'flex-start' }]}>
                            <Text style={[styles.statusPillText, { color: req.status === 'approved' ? Colors.tint : Colors.red }]}>
                              {req.status === 'approved' ? 'Accepted' : 'Declined'}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* ── Request to Join input ── */}
        {showRequestInput && (
          <>
            <Text style={CommonStyles.sectionHeader}>Your Message</Text>
            <View style={[styles.groupedSection, { padding: Layout.screenPadding }]}>
              <TextInput
                style={styles.msgInput}
                placeholder="Add a message (optional)"
                placeholderTextColor={Colors.secondaryLabel}
                value={requestMessage}
                onChangeText={setRequestMessage}
                multiline
                maxLength={200}
              />
              <View style={styles.msgActions}>
                <TouchableOpacity onPress={() => { setShowRequestInput(false); setRequestMessage(''); }}>
                  <Text style={{ ...Typography.subheadline, color: Colors.secondaryLabel }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.sendBtn} onPress={handleRequestToJoin} disabled={requestToJoin.isPending}>
                  {requestToJoin.isPending ? <ActivityIndicator color="#000" size="small" /> : <Text style={styles.sendBtnText}>Send Request</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── Bottom CTA — frosted glass bar ── */}
      {game.status !== 'cancelled' && !isPastGame && (
        <BlurView intensity={40} tint="dark" style={styles.bottomBar}>
          {isCreator ? (
            <TouchableOpacity style={CommonStyles.dangerButton} onPress={handleCancel}>
              <Text style={CommonStyles.dangerButtonText}>Cancel Match</Text>
            </TouchableOpacity>
          ) : joined ? (
            <TouchableOpacity style={CommonStyles.dangerButton} onPress={handleLeave}>
              <Text style={CommonStyles.dangerButtonText}>Leave Match</Text>
            </TouchableOpacity>
          ) : myRequestStatus === 'pending' ? (
            <View style={styles.pendingBtn}>
              <Circle color={Colors.orange} size={12} fill={Colors.orange} />
              <Text style={styles.pendingBtnText}>Request Pending</Text>
            </View>
          ) : myRequestStatus === 'rejected' ? (
            <View style={styles.disabledBtn}>
              <Text style={styles.disabledBtnText}>Request Declined</Text>
            </View>
          ) : isFull ? (
            <View style={styles.disabledBtn}>
              <Text style={styles.disabledBtnText}>Match Full</Text>
            </View>
          ) : (
            <TouchableOpacity style={CommonStyles.primaryButton} onPress={() => setShowRequestInput(true)}>
              <Text style={CommonStyles.primaryButtonText}>Request to Join</Text>
            </TouchableOpacity>
          )}
        </BlurView>
      )}

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { ...Typography.subheadline, color: Colors.secondaryLabel },

  // Nav
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding, paddingVertical: 8,
  },
  backButton: {
    flexDirection: 'row', alignItems: 'center',
  },
  backText: {
    ...Typography.body, color: Colors.tint, marginLeft: -4,
  },
  countdownPill: {
    backgroundColor: Colors.tintMuted,
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: Layout.pillRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.tintGlass,
  },
  countdownText: { ...Typography.footnote, fontWeight: '500', color: Colors.tint },

  // Title
  titleSection: { paddingHorizontal: Layout.screenPadding, paddingBottom: Spacing.lg },
  largeTitle: { ...Typography.largeTitle, color: Colors.label },
  titleMeta: { ...Typography.subheadline, color: Colors.secondaryLabel, marginTop: 2 },
  tagRow: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  tag: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
    backgroundColor: Colors.cardBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  tagText: { ...Typography.footnote, fontWeight: '500', color: Colors.label },
  statusBanner: { borderRadius: 8, paddingVertical: 8, marginTop: Spacing.lg, alignItems: 'center' },
  statusBannerText: { ...Typography.footnote, fontWeight: '600' },

  // Grouped sections
  groupedSection: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  groupedRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: Layout.screenPadding,
    minHeight: 44, gap: 12,
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },
  rowLabel: { ...Typography.body, color: Colors.label },
  rowDetail: { ...Typography.footnote, color: Colors.secondaryLabel, marginTop: 1 },
  emptyTitle: { ...Typography.headline, color: Colors.label },

  // Progress
  progressTrack: { flex: 1, height: 4, backgroundColor: Colors.elevatedBg, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },

  // Requests
  reliabilityBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  reliabilityText: { ...Typography.caption2, fontWeight: '600' },
  acceptBtn: { backgroundColor: Colors.tint, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 7 },
  acceptBtnText: { ...Typography.footnote, fontWeight: '600', color: '#000' },
  declineBtn: { backgroundColor: 'rgba(255, 69, 58, 0.12)', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 7 },
  declineBtnText: { ...Typography.footnote, fontWeight: '600', color: Colors.red },
  statusPill: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 },
  statusPillText: { ...Typography.footnote, fontWeight: '500' },

  // Request input
  msgInput: {
    backgroundColor: Colors.elevatedBg, borderRadius: 10, padding: 12,
    ...Typography.body, color: Colors.label, minHeight: 56, textAlignVertical: 'top',
    letterSpacing: 0,
  },
  msgActions: { flexDirection: 'row', gap: 12, justifyContent: 'flex-end', marginTop: 12 },
  sendBtn: { backgroundColor: Colors.tint, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  sendBtnText: { ...Typography.footnote, fontWeight: '600', color: '#000' },

  // Bottom bar
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: Layout.screenPadding, paddingTop: 12, paddingBottom: 36,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.separator,
    overflow: 'hidden',
  },
  pendingBtn: {
    backgroundColor: 'rgba(255, 159, 10, 0.12)', borderRadius: Layout.largeButtonRadius,
    height: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  pendingBtnText: { ...Typography.headline, color: Colors.orange },
  disabledBtn: {
    backgroundColor: Colors.elevatedBg, borderRadius: Layout.largeButtonRadius,
    height: 50, justifyContent: 'center', alignItems: 'center',
  },
  disabledBtnText: { ...Typography.headline, color: Colors.secondaryLabel },
});
