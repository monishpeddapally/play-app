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
  Share,
  ImageBackground,
  StatusBar,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Users, ArrowLeft, Shield, Circle, ChevronDown, ChevronUp, Clock, Navigation, ChevronRight, CalendarPlus, UserPlus, UserCheck, Check, Share2, X } from 'lucide-react-native';
import * as Calendar from 'expo-calendar';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString, parseGameDateTime } from '@/lib/date-utils';
import { formatLabel, BALL_LABELS, displayLabel, SKILL_LABELS, ROLE_LABELS, BATTING_LABELS } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useUser } from '@/providers/UserProvider';
import { useFriends } from '@/providers/FriendsProvider';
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

const BALL_COLORS: Record<string, string> = {
  Leather: '#FF453A',
  Tennis: '#FFD60A',
  Tape: '#A0A0A0',
  leather: '#FF453A',
  tennis: '#FFD60A',
  tape: '#A0A0A0',
};

const BALL_DOT: Record<string, string> = {
  Leather: '🔴',
  Tennis: '🟡',
  Tape: '⚪',
  leather: '🔴',
  tennis: '🟡',
  tape: '⚪',
};

// Public share host. Keep in sync with /app/game-created/[id].tsx.
// The site detects /g/<id>, tries the play-app:// deep link first, and
// falls back to the App Store for users who don't have the app yet.
const SHARE_BASE = 'https://share-site-ecru.vercel.app';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isSignedIn } = useUser();
  const insets = useSafeAreaInsets();
  const { requestToJoin, handleRequest, leaveGame, cancelGame, isGameJoined, isGameCreator, refreshGames } = useGames();
  const { isFriend, hasPendingRequestTo, sendRequest } = useFriends();
  const { showAlert, AlertComponent } = useCustomAlert();
  // Optimistic: once the user taps 'Add Friend' we immediately show
  // 'Requested' without waiting for the query cache to refetch.
  const [justRequestedIds, setJustRequestedIds] = useState<Set<string>>(new Set());

  // Match-day status chips. We want teammates to answer a one-tap
  // "are you still coming?" the morning of the match. Only show today
  // and the day of (treat 'today' = same YYYY-MM-DD as game.date).
  // Updates are optimistic locally so the UI feels instant.
  const updateArrivalStatus = async (
    status: 'on_the_way' | 'running_late' | 'cant_make_it' | 'arrived'
  ) => {
    if (!user?.id || !game) return;
    const me = participants.find((p: any) => p.user_id === user.id);
    if (!me) return;
    // Toggle off if they tap the active chip.
    const next = me.arrival_status === status ? null : status;
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    // Optimistic
    setParticipants((prev) =>
      prev.map((p: any) =>
        p.user_id === user.id
          ? { ...p, arrival_status: next, arrival_status_updated_at: new Date().toISOString() }
          : p
      )
    );
    try {
      await supabase
        .from('game_participants')
        .update({
          arrival_status: next,
          arrival_status_updated_at: new Date().toISOString(),
        })
        .eq('id', me.id);
    } catch (e: any) {
      console.warn('Failed to update arrival status:', e);
      // Revert on failure
      fetchGame();
    }
  };

  const handleAddSquadFriend = async (targetUserId: string) => {
    if (!targetUserId) return;
    setJustRequestedIds((prev) => {
      const next = new Set(prev);
      next.add(targetUserId);
      return next;
    });
    try {
      await sendRequest.mutateAsync(targetUserId);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      // Revert optimistic flip on error
      setJustRequestedIds((prev) => {
        const next = new Set(prev);
        next.delete(targetUserId);
        return next;
      });
      showAlert('Error', e.message || 'Failed to send friend request');
    }
  };

  const [game, setGame] = useState<Game | null>(null);
  const [venueImage, setVenueImage] = useState<string | null>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [requests, setRequests] = useState<GameRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [showRequestInput, setShowRequestInput] = useState(false);
  // Was the current message auto-filled from the user's cricket profile?
  // We track this so we only overwrite an auto-filled message on re-open —
  // anything the user typed manually should be preserved.
  const [messageIsAutoFill, setMessageIsAutoFill] = useState(false);
  const [myRequestStatus, setMyRequestStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');
  const [showRequests, setShowRequests] = useState(true);
  // Collapsible squad: keep the 'People' card compact by default so the
  // rest of the page is glanceable. User can expand to see everyone.
  const [showAllPlayers, setShowAllPlayers] = useState(false);
  // Collapsible Match details (equipment + notes). Defaults expanded
  // so equipment + notes are visible without an extra tap; users can
  // still collapse it if they want a tighter view.
  const [showDetails, setShowDetails] = useState(true);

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

      // Venue photo for the hero. Best-effort: if the game has a venue_id
      // joined to a venue with an image URL we use that. Silently skipped
      // on any error so the fallback gradient still renders.
      if (gameData.venue_id) {
        try {
          const { data: v } = await supabase
            .from('venues')
            .select('image, images')
            .eq('id', gameData.venue_id)
            .maybeSingle();
          const img =
            (v as any)?.image ||
            (Array.isArray((v as any)?.images) && (v as any).images[0]) ||
            null;
          setVenueImage(typeof img === 'string' && img.length > 0 ? img : null);
        } catch {
          setVenueImage(null);
        }
      } else {
        setVenueImage(null);
      }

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
        if (!reqsError && reqs) {
          // Client-side: treat any pending request older than its expires_at
          // as effectively expired so the host UI stays clean even before
          // the server-side sweeper runs.
          const now = Date.now();
          const visible = (reqs as GameRequest[]).filter((r: any) => {
            if (r.status !== 'pending') return true;
            if (!r.expires_at) return true;
            return new Date(r.expires_at).getTime() > now;
          });
          setRequests(visible);
        }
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
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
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
      const endDate = new Date(gameDate.getTime() + 3 * 60 * 60 * 1000); // 3 hours

      // Get default calendar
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

  // Look up the signed-in user's cricket profile and build a default
  // "Hi, I'm an X who bats Y and bowls Z" message so hosts aren't just
  // rubber-stamping blank requests. The player can edit or clear it.
  //
  // Returns '' if the user has no profile fields filled in yet, so we
  // don't prefill garbage.
  const buildProfileMessage = async (): Promise<string> => {
    if (!user?.id) return '';
    try {
      const { data, error } = await supabase
        .from('users')
        .select('primary_role, batting_position, bowling_type, skill_level')
        .eq('id', user.id)
        .maybeSingle();
      if (error || !data) return '';

      const fmt = (v?: string | null) =>
        (v || '').toString().replace(/_/g, ' ').trim();
      const role = fmt(data.primary_role);
      const bat = fmt(data.batting_position);
      const bowl = fmt(data.bowling_type);
      const skill = fmt(data.skill_level);

      const parts: string[] = [];
      if (role) parts.push(role);
      if (skill) parts.push(`${skill} level`);
      let line = parts.join(' · ');

      const detail: string[] = [];
      if (bat && bat.toLowerCase() !== 'none') detail.push(`bats ${bat}`);
      if (bowl && bowl.toLowerCase() !== 'none') detail.push(`bowls ${bowl}`);

      if (!line && detail.length === 0) return '';

      let msg = line ? `Hi! I'm a ${line}.` : 'Hi!';
      if (detail.length > 0) msg += ` I ${detail.join(' and ')}. Would love to play.`;
      return msg;
    } catch {
      return '';
    }
  };

  // Deferred auth: guests tapping "Request to Join" jump to /auth with
  // redirectTo pointing back at this game so they land right where they
  // started and can tap Request to Join again (now signed in).
  const routeGuestToAuth = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/auth',
      params: { redirectTo: `/game/${game!.id}`, intent: 'join' },
    } as any);
  };

  const handleRequestToJoin = async () => {
    if (!isSignedIn) {
      routeGuestToAuth();
      return;
    }
    try {
      const res = await requestToJoin.mutateAsync({
        gameId: game!.id,
        message: requestMessage || undefined,
      });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setShowRequestInput(false);
      setRequestMessage('');
      if ((res as any)?.autoApproved) {
        // Open-join match: player is already in the squad. Refresh so the
        // CTA flips to "Leave Match" immediately.
        await refreshGames();
        showAlert("You're in", 'You joined the match. See you on the pitch.');
      } else {
        setMyRequestStatus('pending');
        showAlert('Request Sent', 'The host will review your request.');
      }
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

  // Hosts who cancel close to start time damage everyone's plans, so we
  // mirror the late-leave warning ladder for players. The penalty points
  // (−15 / −7) live in cancelGameMutation; the copy here has to match.
  const handleCancel = () => {
    const gameDateTime = parseGameDateTime(game!.date, game!.start_time);
    const hoursUntil = (gameDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    let title: string, message: string, confirmLabel: string;

    if (hoursUntil <= 12 && hoursUntil > 0) {
      title = 'Cancel Within 12 Hours?';
      message = 'This match starts very soon and players are counting on you. Cancelling now will:\n\n• Reduce your reliability score by 15 points\n• A low reliability score is visible to players deciding whether to join your future matches.\n\nIf you must cancel, let the squad know why.';
      confirmLabel = 'Cancel Anyway (−15)';
    } else if (hoursUntil <= 24 && hoursUntil > 0) {
      title = 'Cancel Within 24 Hours?';
      message = 'This match starts within 24 hours. Cancelling now will:\n\n• Reduce your reliability score by 7 points\n• Players can see a host’s reliability score before joining future matches.\n\nTry to give more notice next time.';
      confirmLabel = 'Cancel Anyway (−7)';
    } else {
      title = 'Cancel Match?';
      message = 'This will cancel the match for all players. No reliability penalty at this notice.';
      confirmLabel = 'Cancel Match';
    }

    showAlert(title, message, [
      { text: 'Keep', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: async () => {
        try {
          await cancelGame.mutateAsync(game!.id);
          safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
          router.back();
        } catch (e: any) { showAlert('Error', e.message || 'Failed to cancel'); }
      }},
    ]);
  };

  // Native share sheet. Host-only entry-point from the header. We prebuild a
  // WhatsApp-friendly message so recipients can read key details even before
  // tapping the link. The URL goes through our Vercel redirector which tries
  // play-app:// first and falls back to the App Store.
  const handleShare = async () => {
    if (!game) return;
    try {
      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
      const url = `${SHARE_BASE}/g/${game.id}`;
      const overs = game.custom_overs ? ` (${game.custom_overs} overs)` : '';
      const ballLbl = game.ball_type ? (BALL_LABELS[game.ball_type] || game.ball_type) : '';
      const dateStr = (() => {
        try {
          const d = parseGameDateTime(game.date, game.start_time);
          return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        } catch { return game.date; }
      })();
      const spotsTotal = (game as any).spots_total || (game as any).max_players || game.players_per_side;
      const spotsFilled = (game as any).spots_filled ?? '';
      const lines = [
        `Cricket match on ${dateStr} at ${game.start_time}`,
        game.venue_name ? `Venue: ${game.venue_name}` : null,
        game.format ? `Format: ${formatLabel(game.format)}${overs}` : null,
        ballLbl ? `Ball: ${ballLbl}` : null,
        spotsTotal ? `Spots: ${spotsFilled}/${spotsTotal}` : null,
        '',
        `Join here: ${url}`,
      ].filter(Boolean) as string[];
      await Share.share(
        {
          message: lines.join('\n'),
          url: Platform.OS === 'ios' ? url : undefined,
          title: 'Join my cricket match on Play',
        },
        { subject: 'Join my cricket match on Play', dialogTitle: 'Share match' },
      );
    } catch (_) {
      // user cancelled share sheet — no-op
    }
  };

  // --- Loading / Not Found ---
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={DARK.green} />
          <Text style={styles.loadingText}>Loading match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!game) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>🏏</Text>
          <Text style={[styles.loadingText, { color: DARK.text, fontSize: 18, fontWeight: '700' }]}>Match Not Found</Text>
          <Text style={[styles.loadingText, { marginTop: 4 }]}>This match may have been removed.</Text>
          <TouchableOpacity style={styles.goBackBtn} onPress={() => router.back()}>
            <Text style={styles.goBackBtnText}>Go Back</Text>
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
  const skillColor = SKILL_COLORS[game.skill_level] || DARK.secondaryText;
  const skillLabel = SKILL_LABELS[game.skill_level] || 'All Levels';
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const isPastGame = game.status === 'completed' || game.date < toLocalDateString(new Date());
  const timeUntil = !isPastGame ? getTimeUntil(game.date, game.start_time) : null;
  const ballLabel = game.ball_type ? (BALL_LABELS[game.ball_type] || game.ball_type) : '';

  const HeroBackground: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const heroPadTop = insets.top + 12;
    if (venueImage) {
      return (
        <ImageBackground
          source={{ uri: venueImage }}
          style={[styles.hero, { paddingTop: heroPadTop }]}
          imageStyle={styles.heroImage}
        >
          {/* Dark scrim so text stays legible over any photo */}
          <LinearGradient
            colors={['rgba(15,20,25,0.55)', 'rgba(15,20,25,0.92)']}
            style={StyleSheet.absoluteFillObject}
          />
          {children}
        </ImageBackground>
      );
    }
    return (
      <LinearGradient
        colors={['#162420', '#0F1419']}
        style={[styles.hero, { paddingTop: heroPadTop }]}
      >
        {children}
      </LinearGradient>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} progressViewOffset={insets.top} />}
      >
        {/* Hero Header */}
        <HeroBackground>
          {/* Nav row */}
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft color={DARK.text} size={22} />
            </TouchableOpacity>
            <View style={styles.navRight}>
              {timeUntil && (
                <View style={styles.countdownPill}>
                  <Clock color={DARK.green} size={13} />
                  <Text style={styles.countdownText}>{timeUntil}</Text>
                </View>
              )}
              {/* Host-only Cancel pill. Labeled so it's unambiguous:
                  a lone X reads like 'close the page', not 'cancel
                  the match'. Still understated vs the bottom Share
                  CTA so the destructive action doesn't dominate. */}
              {isCreator && game.status !== 'cancelled' && !isPastGame && (
                <TouchableOpacity
                  onPress={handleCancel}
                  style={styles.cancelPill}
                  accessibilityLabel="Cancel match"
                  accessibilityRole="button"
                >
                  <X color={DARK.red} size={14} />
                  <Text style={styles.cancelPillText}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Format + Overs */}
          <Text style={styles.heroTitle}>{formatLabel(game.format)}</Text>
          {game.custom_overs && (
            <Text style={styles.heroOvers}>{game.custom_overs} Overs  ·  {game.players_per_side || 11}v{game.players_per_side || 11}</Text>
          )}
          {!game.custom_overs && game.players_per_side && (
            <Text style={styles.heroOvers}>{game.players_per_side}v{game.players_per_side}</Text>
          )}

          {/* Tag row */}
          <View style={styles.tagRow}>
            {ballLabel ? (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{(game.ball_type && BALL_DOT[game.ball_type]) || ''} {ballLabel}</Text>
              </View>
            ) : null}
            <View style={[styles.tag, { borderColor: skillColor + '60' }]}>
              <Text style={[styles.tagText, { color: skillColor }]}>{skillLabel}</Text>
            </View>
          </View>

          {/* Status banners */}
          {game.status === 'cancelled' && (
            <View style={[styles.statusBanner, { backgroundColor: DARK.red + '18' }]}>
              <Text style={[styles.statusBannerText, { color: DARK.red }]}>Cancelled</Text>
            </View>
          )}
          {isPastGame && game.status !== 'cancelled' && (
            <View style={[styles.statusBanner, { backgroundColor: DARK.green + '18' }]}>
              <Text style={[styles.statusBannerText, { color: DARK.green }]}>Completed</Text>
            </View>
          )}
        </HeroBackground>

        <View style={styles.body}>

          {/* ── Scorecard (post-match, read-only for non-hosts) ── */}
          {isPastGame && (game.team_a_runs != null || game.team_b_runs != null || game.winning_team) && (
            <View style={styles.scorecard}>
              <Text style={styles.scorecardLabel}>RESULT</Text>
              <View style={styles.scoreGrid}>
                <View style={styles.scoreTeam}>
                  <Text style={styles.scoreTeamName}>Team A</Text>
                  <Text style={styles.scoreTeamRuns}>{game.team_a_runs ?? '-'}</Text>
                </View>
                <Text style={styles.scoreVs}>vs</Text>
                <View style={styles.scoreTeam}>
                  <Text style={styles.scoreTeamName}>Team B</Text>
                  <Text style={styles.scoreTeamRuns}>{game.team_b_runs ?? '-'}</Text>
                </View>
              </View>
              {game.winning_team && (
                <Text style={styles.winnerLabel}>
                  {game.winning_team === 'tie' ? 'Match tied' : `Team ${game.winning_team} won`}
                </Text>
              )}
              {game.result_notes ? (
                <Text style={styles.resultNotes}>{game.result_notes}</Text>
              ) : null}
            </View>
          )}

          {/* ── Match-day arrival status chips ── */}
          {/* Show only on the day of the match for signed-in participants
              (including the host). Gives teammates a live "who's coming?"
              signal without chat. Hidden once the match date passes. */}
          {(() => {
            const today = toLocalDateString(new Date());
            const isMatchDay = game.date === today && game.status !== 'cancelled';
            const myPart = participants.find((p: any) => p.user_id === user?.id);
            if (!isMatchDay || !myPart) return null;
            const chips: { key: 'on_the_way' | 'running_late' | 'cant_make_it' | 'arrived'; label: string; color: string }[] = [
              { key: 'on_the_way', label: 'On my way', color: DARK.green },
              { key: 'running_late', label: 'Running late', color: DARK.orange },
              { key: 'arrived', label: 'Arrived', color: DARK.green },
              { key: 'cant_make_it', label: "Can't make it", color: DARK.red },
            ];
            return (
              <View style={styles.statusChipsWrap}>
                <Text style={styles.statusChipsHeader}>Your status</Text>
                <View style={styles.statusChipsRow}>
                  {chips.map((c) => {
                    const active = myPart.arrival_status === c.key;
                    return (
                      <TouchableOpacity
                        key={c.key}
                        style={[
                          styles.statusChip,
                          active && { backgroundColor: c.color + '22', borderColor: c.color },
                        ]}
                        onPress={() => updateArrivalStatus(c.key)}
                        activeOpacity={0.75}
                      >
                        <Text style={[styles.statusChipText, active && { color: c.color }]}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })()}

          {/* ═══ SPOTS CARD ═══
              Pulled out of the Schedule card so match-fill gets its own
              dedicated surface — it's the single most important signal
              on this screen ("can I still join?"). Card sits above
              Schedule so users see fill state before logistics. */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SPOTS</Text>
            <View style={[styles.spotsBlock, { marginTop: 4 }]}>
              <View style={styles.spotsHeader}>
                <Users color={isPastGame ? DARK.secondaryText : DARK.green} size={18} />
                <Text style={styles.spotsCount}>
                  {isPastGame ? `${spotsFilled} players` : `${spotsFilled}/${spotsTotal} players`}
                </Text>
                {isPastGame ? null : !isFull ? (
                  <Text style={styles.spotsOpen}>{spotsLeft} open</Text>
                ) : (
                  <Text style={[styles.spotsOpen, { color: DARK.orange }]}>Full</Text>
                )}
              </View>
              {!isPastGame && (
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${fillPercent * 100}%`, backgroundColor: isFull ? DARK.orange : DARK.green },
                    ]}
                  />
                </View>
              )}
            </View>
          </View>

          {/* ═══ SCHEDULE CARD ═══
              Date + venue + calendar/directions actions. Spots moved
              to its own card above; this card focuses purely on
              "when and where". */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SCHEDULE</Text>

            {/* Date & Time */}
            <View style={styles.cardRow}>
              <Clock color={DARK.secondaryText} size={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoValue}>{formatDate(game.date)}  ·  {game.start_time}</Text>
              </View>
            </View>

            {/* Venue */}
            <View style={[styles.cardRow, { marginTop: 10 }]}>
              <MapPin color={DARK.secondaryText} size={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoValue}>{game.venue_name || 'Venue TBD'}</Text>
                {game.venue_address ? <Text style={styles.infoSub}>{game.venue_address}</Text> : null}
              </View>
            </View>

            {/* Action buttons — rectangular, equal-width 50/50 so they
                match the visual weight of the sticky Share CTA. When
                only one is available (e.g. past match with a venue)
                it still fills the row cleanly thanks to flex: 1. */}
            {(!isPastGame || game.venue_name) && (
              <View style={styles.actionRow}>
                {!isPastGame && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={addToCalendar}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Add to calendar"
                  >
                    <CalendarPlus color={DARK.green} size={16} />
                    <Text style={styles.actionBtnText}>Add to calendar</Text>
                  </TouchableOpacity>
                )}
                {game.venue_name && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={openMaps}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Get directions"
                  >
                    <Navigation color={DARK.green} size={16} />
                    <Text style={styles.actionBtnText}>Directions</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* ═══ PEOPLE CARD ═══
              Host always visible at the top of the card. Players below,
              capped to 3 rows by default so the page doesn't get pushed
              down by a long list. 'Show all' expands. */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>PEOPLE</Text>

            {/* Host — tap to open profile */}
            <TouchableOpacity
              style={styles.hostRow}
              onPress={() => { if (game.creator_id) router.push(`/player/${game.creator_id}` as any); }}
              activeOpacity={0.6}
            >
              <CricketAvatar avatarId={(game as any).creator?.avatar_id} fallbackName={(game as any).creator_name} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.hostName}>{(game as any).creator_name || 'Unknown'}</Text>
                <Text style={styles.hostLabel}>Host</Text>
              </View>
              <ChevronRight color={DARK.secondaryText} size={18} />
            </TouchableOpacity>

            {/* Players (non-host participants). Collapse to 3 rows + a
                'Show all N players' CTA. Hosts always see everyone since
                they're managing the match. */}
            {participants.length > 0 && (() => {
              const nonHost = participants.filter((p: any) => p.user_id !== game.creator_id);
              if (nonHost.length === 0) return null;
              const shouldCollapse = !showAllPlayers && !isCreator && nonHost.length > 3;
              const visible = shouldCollapse ? nonHost.slice(0, 3) : nonHost;
              const today = toLocalDateString(new Date());
              const isMatchDay = game.date === today && game.status !== 'cancelled';
              return (
                <View>
                  <View style={styles.cardHairline} />
                  <Text style={styles.cardSubLabel}>Players ({nonHost.length})</Text>
                  {visible.map((p: any) => {
                    const pUser = p.user || {};
                    const isSelf = isSignedIn && user?.id === p.user_id;
                    const alreadyFriend = p.user_id ? isFriend(p.user_id) : false;
                    const pendingReq =
                      p.user_id &&
                      (hasPendingRequestTo(p.user_id) || justRequestedIds.has(p.user_id));
                    const showAction = isSignedIn && !isSelf && !!p.user_id;
                    const statusLabel =
                      isMatchDay && p.arrival_status
                        ? p.arrival_status === 'on_the_way'
                          ? { text: 'On the way', color: DARK.green }
                          : p.arrival_status === 'running_late'
                          ? { text: 'Running late', color: DARK.orange }
                          : p.arrival_status === 'arrived'
                          ? { text: 'Arrived', color: DARK.green }
                          : { text: "Can't make it", color: DARK.red }
                        : null;
                    return (
                      <TouchableOpacity
                        key={p.id || p.user_id}
                        style={styles.squadRow}
                        onPress={() => p.user_id && router.push(`/player/${p.user_id}` as any)}
                        activeOpacity={0.7}
                      >
                        <CricketAvatar avatarId={pUser.avatar_id} fallbackName={pUser.name} size={40} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.squadName} numberOfLines={1}>
                            {pUser.name || 'Player'}{isSelf ? ' (You)' : ''}
                          </Text>
                          {statusLabel ? (
                            <Text style={[styles.squadMeta, { color: statusLabel.color, fontWeight: '700' }]} numberOfLines={1}>
                              {statusLabel.text}
                            </Text>
                          ) : (pUser.primary_role || pUser.batting_position) && (
                            <Text style={styles.squadMeta} numberOfLines={1}>
                              {[
                                pUser.primary_role ? displayLabel(pUser.primary_role, ROLE_LABELS) : null,
                                pUser.batting_position ? displayLabel(pUser.batting_position, BATTING_LABELS) : null,
                              ].filter(Boolean).join('  ·  ')}
                            </Text>
                          )}
                        </View>
                        {showAction && (
                          alreadyFriend ? (
                            <View style={[styles.squadBtn, styles.squadBtnFriend]}>
                              <UserCheck color={DARK.green} size={14} />
                              <Text style={[styles.squadBtnText, { color: DARK.green }]}>Friends</Text>
                            </View>
                          ) : pendingReq ? (
                            <View style={[styles.squadBtn, styles.squadBtnPending]}>
                              <Check color={DARK.secondaryText} size={14} />
                              <Text style={[styles.squadBtnText, { color: DARK.secondaryText }]}>Requested</Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={[styles.squadBtn, styles.squadBtnAdd]}
                              onPress={(e) => {
                                e.stopPropagation();
                                handleAddSquadFriend(p.user_id);
                              }}
                              disabled={sendRequest.isPending}
                            >
                              <UserPlus color={DARK.green} size={14} />
                              <Text style={[styles.squadBtnText, { color: DARK.green }]}>Add</Text>
                            </TouchableOpacity>
                          )
                        )}
                      </TouchableOpacity>
                    );
                  })}
                  {shouldCollapse && (
                    <TouchableOpacity
                      onPress={() => setShowAllPlayers(true)}
                      activeOpacity={0.7}
                      style={styles.showAllBtn}
                    >
                      <Text style={styles.showAllText}>
                        Show all {nonHost.length} players
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })()}
          </View>

          {/* ═══ MATCH DETAILS CARD (collapsible) ═══
              Equipment + notes live here. Always renders so players can
              confirm there are no host notes (vs. wondering if they missed
              something). Defaults collapsed — most users don't need this
              every time they open the page. */}
          <View style={styles.card}>
            <TouchableOpacity
              onPress={() => setShowDetails((v) => !v)}
              activeOpacity={0.7}
              style={styles.cardCollapseHeader}
              accessibilityRole="button"
              accessibilityState={{ expanded: showDetails }}
            >
              <Text style={styles.cardTitle}>MATCH DETAILS</Text>
              {showDetails
                ? <ChevronUp color={DARK.secondaryText} size={18} />
                : <ChevronDown color={DARK.secondaryText} size={18} />}
            </TouchableOpacity>
            {showDetails && (
              <View style={{ marginTop: 12, gap: 16 }}>
                {/* Equipment */}
                <View>
                  <Text style={styles.cardSubLabel}>Equipment</Text>
                  {game.equipment_provided && game.equipment_provided.length > 0 ? (
                    <View style={styles.equipmentRow}>
                      <Text style={styles.equipmentIcon}>✅</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.equipmentSharing}>Host is sharing</Text>
                        <Text style={styles.equipmentItems}>{game.equipment_provided.join('  ·  ')}</Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.equipmentRow}>
                      <Text style={styles.equipmentIcon}>🎒</Text>
                      <Text style={styles.equipmentBring}>Bring your own gear</Text>
                    </View>
                  )}
                </View>

                {/* Notes — always rendered. Empty state tells the player
                    the host didn't leave anything, so they don't have to
                    wonder if they missed a detail. */}
                <View>
                  <Text style={styles.cardSubLabel}>Notes</Text>
                  {game.description ? (
                    <Text style={styles.notesText}>{game.description}</Text>
                  ) : (
                    <Text style={styles.notesEmpty}>
                      No special notes for this game from the host.
                    </Text>
                  )}
                </View>
              </View>
            )}
          </View>

          {/* ═══ REQUESTS CARD (host only) ═══
              Kept as its own card so pending approvals stay visually
              separate from 'People' — host's attention lands here. */}
          {isCreator && requests.length > 0 && (
            <View style={styles.card}>
              <TouchableOpacity style={styles.cardCollapseHeader} onPress={() => setShowRequests(!showRequests)} activeOpacity={0.7}>
                <Text style={styles.cardTitle}>
                  REQUESTS{pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
                </Text>
                {showRequests ? <ChevronUp color={DARK.secondaryText} size={18} /> : <ChevronDown color={DARK.secondaryText} size={18} />}
              </TouchableOpacity>

              {showRequests && requests.map((req) => {
                const reqUser = (req as any).user;
                const score = reqUser?.reliability_score ?? 100;
                const scoreColor = score >= 80 ? DARK.green : score >= 50 ? DARK.orange : DARK.red;
                return (
                  <View key={req.id} style={styles.requestCard}>
                    <View style={styles.requestInfo}>
                      <CricketAvatar avatarId={reqUser?.avatar_id} fallbackName={reqUser?.name} size={40} />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={styles.requestName}>{reqUser?.name || 'Player'}</Text>
                          <View style={[styles.reliabilityBadge, { borderColor: scoreColor }]}>
                            <Shield color={scoreColor} size={11} />
                            <Text style={[styles.reliabilityText, { color: scoreColor }]}>{score}%</Text>
                          </View>
                        </View>
                        <Text style={styles.requestMeta}>
                          {reqUser?.primary_role || 'Player'}
                          {reqUser?.games_played ? ` · ${reqUser.games_played} games` : ''}
                        </Text>
                        {score < 50 && <Text style={styles.reliabilityWarn}>Low reliability — history of late cancellations</Text>}
                        {req.message && <Text style={styles.requestMsg}>"{req.message}"</Text>}
                      </View>
                    </View>
                    {req.status === 'pending' ? (
                      <View style={styles.requestActions}>
                        <TouchableOpacity style={styles.acceptBtn} onPress={() => handleApproveReject(req, 'approved')}>
                          <Text style={styles.acceptBtnText}>Accept</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.declineBtn} onPress={() => handleApproveReject(req, 'rejected')}>
                          <Text style={styles.declineBtnText}>Decline</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={[styles.statusPill, { backgroundColor: req.status === 'approved' ? DARK.green + '20' : DARK.red + '20' }]}>
                        <Text style={[styles.statusPillText, { color: req.status === 'approved' ? DARK.green : DARK.red }]}>
                          {req.status === 'approved' ? 'Accepted' : 'Declined'}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}



          {/* ═══ Request-to-Join message card ═══ */}
          {showRequestInput && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>YOUR MESSAGE</Text>
              <TextInput
                style={styles.msgInput}
                placeholder="Add a message (optional)"
                placeholderTextColor={DARK.secondaryText}
                value={requestMessage}
                onChangeText={(t) => {
                  setRequestMessage(t);
                  // Any keystroke means the user has taken ownership of
                  // the message — don't overwrite it on next open.
                  setMessageIsAutoFill(false);
                }}
                multiline
                maxLength={200}
              />
              <View style={styles.msgActions}>
                <TouchableOpacity onPress={() => { setShowRequestInput(false); setRequestMessage(''); }}>
                  <Text style={styles.msgCancel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.msgSendBtn} onPress={handleRequestToJoin} disabled={requestToJoin.isPending}>
                  {requestToJoin.isPending ? <ActivityIndicator color="#000" size="small" /> : <Text style={styles.msgSendText}>Send Request</Text>}
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={{ height: 110 }} />
        </View>
      </ScrollView>

      {/* ── Bottom CTA (past-match review) ── */}
      {isPastGame && game.status !== 'cancelled' && (isCreator || joined) && (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push(`/post-match/${game.id}` as any)}
          >
            <Text style={styles.primaryBtnText}>
              {isCreator ? 'Enter Result' : 'Review Match'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Bottom CTA ── */}
      {game.status !== 'cancelled' && !isPastGame && (
        <View style={styles.bottomBar}>
          {isCreator ? (
            // Primary action for hosts: share. Cancel is a top-right X in
            // the hero now. Flipping these two so the common, constructive
            // action gets the prominent button.
            <TouchableOpacity style={styles.primaryBtn} onPress={handleShare}>
              <Share2 color="#000" size={18} />
              <Text style={[styles.primaryBtnText, { marginLeft: 8 }]}>Share this match</Text>
            </TouchableOpacity>
          ) : joined ? (
            <TouchableOpacity style={styles.dangerBtn} onPress={handleLeave}>
              <Text style={styles.dangerBtnText}>Leave Match</Text>
            </TouchableOpacity>
          ) : myRequestStatus === 'pending' ? (
            <View style={styles.pendingBtn}>
              <Circle color={DARK.orange} size={14} fill={DARK.orange} />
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
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                // Guests: short-circuit to /auth with redirect so we never
                // show the message-input state to someone who can't submit.
                if (!isSignedIn) {
                  routeGuestToAuth();
                  return;
                }
                // Open-join matches: skip the message step entirely. The
                // user already saw the match details — one more modal adds
                // friction with no upside.
                if (game.auto_approve) {
                  handleRequestToJoin();
                  return;
                }
                // Approval-required: prefill the message from the user's
                // cricket profile so the host gets context. Only replace
                // the text if the user hasn't typed their own message yet
                // (or if the existing value was itself auto-filled).
                const canAutoFill =
                  !requestMessage.trim() || messageIsAutoFill;
                if (canAutoFill) {
                  const msg = await buildProfileMessage();
                  if (msg) {
                    setRequestMessage(msg);
                    setMessageIsAutoFill(true);
                  }
                }
                setShowRequestInput(true);
              }}
            >
              <Text style={styles.primaryBtnText}>
                {isSignedIn
                  ? game.auto_approve
                    ? 'Join Match'
                    : 'Request to Join'
                  : 'Sign in to Join'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <AlertComponent />
    </SafeAreaView>
  );
}

// ─────────── Styles ───────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARK.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 15, color: DARK.secondaryText },
  goBackBtn: { backgroundColor: DARK.green, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 20 },
  goBackBtnText: { color: '#000', fontSize: 15, fontWeight: '700' },

  // Hero
  hero: {
    paddingBottom: 28,
    paddingHorizontal: 20,
    // paddingTop set at runtime = insets.top + 12 so content clears the
    // status bar while the background still extends edge-to-edge.
    overflow: 'hidden',
  },
  heroImage: {
    // ImageBackground renders the underlying Image with these styles.
    // cover + slight desaturation-via-overlay gives a consistent mood
    // regardless of which venue photo is used.
    resizeMode: 'cover',
  },
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingBottom: 20,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    // Slightly translucent so the button remains visible whether the
    // hero is a solid gradient or a venue photo.
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  navRight: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  shareBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(0,200,83,0.18)',
    borderWidth: 1, borderColor: DARK.green + '55',
    justifyContent: 'center', alignItems: 'center',
  },
  // Host-only cancel pill in the hero. Labeled so it reads as 'cancel
  // the match' rather than 'close the page'. Subtle red tint keeps
  // the destructive action from dominating the hero.
  cancelPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    height: 38, paddingHorizontal: 14, borderRadius: 19,
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderWidth: 1, borderColor: DARK.red + '55',
  },
  cancelPillText: {
    color: DARK.red, fontSize: 13, fontWeight: '700',
  },
  countdownPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(0,200,83,0.2)',
    borderWidth: 1, borderColor: DARK.green + '55',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20,
  },
  countdownText: { fontSize: 13, fontWeight: '700', color: DARK.green },
  heroTitle: { fontSize: 32, fontWeight: '800', color: DARK.text, letterSpacing: -0.5 },
  heroOvers: { fontSize: 16, fontWeight: '600', color: DARK.secondaryText, marginTop: 4 },
  tagRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tag: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
    backgroundColor: DARK.card, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  tagText: { fontSize: 13, fontWeight: '600', color: DARK.text },
  statusBanner: { borderRadius: 10, paddingVertical: 8, marginTop: 16, alignItems: 'center' },
  statusBannerText: { fontSize: 14, fontWeight: '700' },

  // Body
  // Body uses vertical gap between cards — the cards themselves carry
  // their own internal padding and borders so we don't need dividers.
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  divider: { height: 1, backgroundColor: DARK.cardBorder, marginVertical: 16 },

  // ================== SHARED CARD SYSTEM ==================
  // Single visual shell used by Schedule / People / Match details /
  // Requests / Your message. Standardising the container makes the
  // page scan as a list of peer sections instead of a river of loose
  // rows.
  card: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    padding: 16,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DARK.secondaryText,
    letterSpacing: 1.2,
    marginBottom: 14,
  },
  cardSubLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardHairline: {
    height: 1,
    backgroundColor: DARK.cardBorder,
    marginVertical: 14,
    opacity: 0.6,
  },
  cardCollapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // No marginBottom — the body inside adds its own top margin when
    // expanded so the header height stays constant when collapsed.
  },
  showAllBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  showAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.green,
    letterSpacing: 0.3,
  },

  // Spots — promoted to a stat block with a header row (icon + count +
  // open/full label) and a full-width progress bar beneath. The bar is
  // a prominent signal of match fill, so it's sized bigger than a
  // hairline and given a bit of vertical breathing room.
  spotsBlock: { gap: 10 },
  spotsHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spotsCount: { flex: 1, fontSize: 15, fontWeight: '700', color: DARK.text },
  // Legacy names kept in case other screens reference them.
  spotsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spotsText: { fontSize: 14, fontWeight: '600', color: DARK.text },
  // Track uses the outer bg (not card) because this control now lives
  // inside a card — same-color-as-card would render invisible. Bumped
  // from 5pt → 10pt so the fill reads as a real piece of info.
  progressTrack: { height: 10, backgroundColor: DARK.bg, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: DARK.cardBorder },
  progressFill: { height: '100%', borderRadius: 6 },
  spotsOpen: { fontSize: 13, fontWeight: '700', color: DARK.green },

  // Info rows
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  infoValue: { fontSize: 15, fontWeight: '600', color: DARK.text },
  infoSub: { fontSize: 13, color: DARK.secondaryText, marginTop: 2 },

  // Action buttons (Add to calendar / Directions). Rectangular and
  // equal-width so they feel like a real two-up control — same
  // silhouette as the sticky Share CTA, just split across the row.
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: DARK.green + '15',
    borderWidth: 1,
    borderColor: DARK.green + '40',
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.green,
  },

  // Host row — now lives inside the People card, so no background /
  // border / margin of its own. Just a flat clickable row.
  hostRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 4,
  },
  hostName: { fontSize: 16, fontWeight: '700', color: DARK.text },
  hostLabel: { fontSize: 12, fontWeight: '600', color: DARK.green, marginTop: 1 },

  // Sections
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: DARK.secondaryText, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 },

  // Equipment
  equipmentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  equipmentIcon: { fontSize: 20 },
  equipmentSharing: { fontSize: 15, fontWeight: '600', color: DARK.green },
  equipmentItems: { fontSize: 14, color: DARK.secondaryText, marginTop: 2 },
  equipmentBring: { fontSize: 15, fontWeight: '600', color: DARK.secondaryText },

  // Notes
  notesText: { fontSize: 15, color: DARK.text, lineHeight: 22 },
  // Muted, italicized empty state so it's visually distinct from a real
  // host note and reads as a system message.
  notesEmpty: { fontSize: 14, color: DARK.secondaryText, lineHeight: 20, fontStyle: 'italic' },

  // Scorecard
  scorecard: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    padding: 16,
  },
  scorecardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: DARK.secondaryText,
    letterSpacing: 1,
    marginBottom: 10,
  },
  scoreGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreTeam: {
    flex: 1,
    alignItems: 'center',
  },
  scoreTeamName: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.secondaryText,
    marginBottom: 4,
  },
  scoreTeamRuns: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  scoreVs: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.secondaryText,
    marginHorizontal: 10,
  },
  winnerLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.green,
    textAlign: 'center',
    marginTop: 10,
  },
  resultNotes: {
    fontSize: 13,
    color: DARK.secondaryText,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },

  // Arrival status chips (match day)
  // Match-day 'are you coming?' chips — promoted to card for visual
  // consistency with the rest of the restructured page.
  statusChipsWrap: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    padding: 16,
  },
  statusChipsHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  statusChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.secondaryText,
  },

  // Squad
  squadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  squadName: { fontSize: 15, fontWeight: '600', color: DARK.text },
  squadMeta: { fontSize: 13, color: DARK.secondaryText, marginTop: 2 },
  squadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
  },
  squadBtnAdd: { backgroundColor: DARK.green + '14', borderColor: DARK.green + '55' },
  squadBtnFriend: { backgroundColor: DARK.green + '14', borderColor: DARK.green + '55' },
  squadBtnPending: { backgroundColor: DARK.card, borderColor: DARK.cardBorder },
  squadBtnText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },

  // Requests
  requestCard: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: DARK.cardBorder },
  requestInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  requestName: { fontSize: 15, fontWeight: '600', color: DARK.text },
  requestMeta: { fontSize: 13, color: DARK.secondaryText, marginTop: 2 },
  requestMsg: { fontSize: 13, color: DARK.secondaryText, fontStyle: 'italic', marginTop: 4 },
  reliabilityBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  reliabilityText: { fontSize: 11, fontWeight: '700' },
  reliabilityWarn: { fontSize: 12, color: DARK.red, fontWeight: '500', marginTop: 4 },
  requestActions: { flexDirection: 'row', gap: 10, marginLeft: 52 },
  acceptBtn: { backgroundColor: DARK.green, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 8 },
  acceptBtnText: { fontSize: 14, fontWeight: '700', color: '#000' },
  declineBtn: { backgroundColor: DARK.red + '20', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 8 },
  declineBtnText: { fontSize: 14, fontWeight: '600', color: DARK.red },
  statusPill: { marginLeft: 52, alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4 },
  statusPillText: { fontSize: 13, fontWeight: '600' },



  // Request input
  msgInput: {
    backgroundColor: DARK.card, borderRadius: 12, padding: 14,
    fontSize: 15, color: DARK.text, minHeight: 60, textAlignVertical: 'top',
    letterSpacing: 0, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  msgActions: { flexDirection: 'row', gap: 12, justifyContent: 'flex-end', marginTop: 12 },
  msgCancel: { fontSize: 15, fontWeight: '600', color: DARK.secondaryText, paddingVertical: 10 },
  msgSendBtn: { backgroundColor: DARK.green, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  msgSendText: { fontSize: 15, fontWeight: '700', color: '#000' },

  // Bottom bar
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: DARK.bg, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36,
    borderTopWidth: 1, borderTopColor: DARK.cardBorder,
  },
  primaryBtn: { backgroundColor: DARK.green, borderRadius: 14, height: 52, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { color: '#000', fontSize: 17, fontWeight: '700' },
  dangerBtn: { backgroundColor: DARK.red + '15', borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: DARK.red },
  dangerBtnText: { color: DARK.red, fontSize: 17, fontWeight: '700' },
  pendingBtn: { backgroundColor: DARK.orange + '15', borderRadius: 14, height: 52, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: DARK.orange },
  pendingBtnText: { color: DARK.orange, fontSize: 17, fontWeight: '700' },
  disabledBtn: { backgroundColor: DARK.cardBorder, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center' },
  disabledBtnText: { color: DARK.secondaryText, fontSize: 17, fontWeight: '600' },
});
