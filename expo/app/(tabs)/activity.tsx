import { useState, useMemo, useEffect, useCallback } from 'react';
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
import { Calendar, Clock, MapPin, Users, ChevronRight, Bell, UserPlus, UserMinus, CheckCircle, XCircle } from 'lucide-react-native';
import { Haptics } from '@/lib/haptics';
import { router, useFocusEffect } from 'expo-router';
import { toLocalDateString, isGameUpcoming } from '@/lib/date-utils';
import { formatLabel } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { useUser } from '@/providers/UserProvider';
import { supabase } from '@/lib/supabase-client';
import { Game } from '@/types';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  game_id?: string;
  read: boolean;
  created_at: string;
}

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
  yellow: '#FFD60A',
};

/** Returns a human-friendly relative date label */
function relativeDate(dateStr: string, timeStr?: string): string {
  const today = new Date();
  const todayStr = toLocalDateString(today);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toLocalDateString(tomorrow);

  if (dateStr === todayStr) return timeStr ? `Today · ${timeStr}` : 'Today';
  if (dateStr === tomorrowStr) return timeStr ? `Tomorrow · ${timeStr}` : 'Tomorrow';

  // Within this week
  const diffMs = new Date(dateStr).getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays > 0 && diffDays <= 6) {
    const dayName = new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' });
    return timeStr ? `${dayName} · ${timeStr}` : `In ${diffDays} days`;
  }

  // Further out
  const formatted = new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
  return timeStr ? `${formatted} · ${timeStr}` : formatted;
}

function relativePast(dateStr: string): string {
  const today = new Date();
  const diffMs = today.getTime() - new Date(dateStr).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function MyMatchesScreen() {
  const [selectedTab, setSelectedTab] = useState<'upcoming' | 'past'>('upcoming');
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const { user, isSignedIn } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();
  const {
    myCreatedGames,
    myJoinedGames,
    isLoading,
    isGameCreator,
    refreshGames,
  } = useGames();

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setNotifications(data as Notification[]);
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Refresh games + notifications whenever this tab regains focus. Without
  // this, a match the user just created on another screen can take up to
  // the stale window to appear in 'Upcoming'.
  useFocusEffect(
    useCallback(() => {
      refreshGames();
      fetchNotifications();
    }, [refreshGames, fetchNotifications])
  );

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = async () => {
    if (!user?.id || unreadCount === 0) return;
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'join_request': return <UserPlus color={DARK.green} size={18} />;
      case 'request_approved': return <CheckCircle color={DARK.green} size={18} />;
      case 'request_rejected': return <XCircle color={DARK.red} size={18} />;
      case 'player_left': return <UserMinus color={DARK.orange} size={18} />;
      default: return <Bell color={DARK.secondaryText} size={18} />;
    }
  };

  const notificationTimeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  const todayStr = toLocalDateString(new Date());

  // Dedupe all my games
  const allMyGames = useMemo(() => {
    const all = [...myCreatedGames, ...myJoinedGames];
    const seen = new Set<string>();
    return all.filter(g => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  }, [myCreatedGames, myJoinedGames]);

  // Split into upcoming, pending, past.
  //
  // "Upcoming" is time-aware (not just date-aware): a 9am match shouldn't
  // still be in Upcoming at 2pm. isGameUpcoming uses end_time when present,
  // otherwise start_time + a 3h buffer, otherwise end of the calendar day.
  const { upcomingGames, pendingGames, pastGames } = useMemo(() => {
    const now = new Date();
    const upcoming = allMyGames
      .filter(g => g.status !== 'cancelled' && g.status !== 'completed' && isGameUpcoming(g, now))
      .sort((a, b) => a.date === b.date ? a.start_time.localeCompare(b.start_time) : a.date.localeCompare(b.date));

    // Pending = games I've requested to join but haven't been approved for yet.
    // Game.status doesn't track this (it's a property of game_requests, not games),
    // so we currently surface no pending games here. Wire this to an outgoing
    // game_requests query if/when we want a dedicated Pending tab.
    const pending: typeof allMyGames = [];

    const past = allMyGames
      .filter(g =>
        g.status === 'completed' ||
        g.status === 'cancelled' ||
        !isGameUpcoming(g, now)
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    return { upcomingGames: upcoming, pendingGames: pending, pastGames: past };
  }, [allMyGames, todayStr]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshGames(), fetchNotifications()]);
    setRefreshing(false);
  };

  const handleGamePress = (game: Game) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/game/${game.id}` as any);
  };

  // Compact match card for this screen
  const MatchCard = ({ game, showRelative = true }: { game: Game; showRelative?: boolean }) => {
    const isHost = isGameCreator(game.id);
    const spotsLeft = game.max_players - game.current_players;
    const isFull = spotsLeft <= 0;
    const isPast = !showRelative; // past tab passes showRelative=false

    return (
      <TouchableOpacity style={styles.matchCard} activeOpacity={0.7} onPress={() => handleGamePress(game)}>
        <View style={styles.matchCardLeft}>
          <View style={styles.matchCardHeader}>
            <Text style={styles.matchSport}>🏏 Cricket</Text>
            {isHost && (
              <View style={styles.hostBadge}>
                <Text style={styles.hostBadgeText}>Hosting</Text>
              </View>
            )}
            {game.format && (
              <View style={styles.formatTag}>
                <Text style={styles.formatTagText}>
                  {formatLabel(game.format)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.matchInfoRow}>
            <Clock color={DARK.secondaryText} size={13} />
            <Text style={styles.matchInfoText}>
              {showRelative ? relativeDate(game.date, game.start_time) : relativePast(game.date)}
            </Text>
          </View>

          <View style={styles.matchInfoRow}>
            <MapPin color={DARK.secondaryText} size={13} />
            <Text style={styles.matchInfoText} numberOfLines={1}>
              {game.venue_name || 'Venue TBD'}
            </Text>
          </View>

          <View style={styles.matchInfoRow}>
            <Users color={isPast ? DARK.secondaryText : DARK.green} size={13} />
            <Text style={[styles.matchInfoText, { color: isPast ? DARK.secondaryText : DARK.green }]}>
              {isPast ? `${game.current_players} players` : `${game.current_players}/${game.max_players} joined`}
            </Text>
            {!isPast && !isFull && (
              <Text style={styles.spotsText}>{spotsLeft} spots left</Text>
            )}
            {!isPast && isFull && (
              <Text style={[styles.spotsText, { color: DARK.orange }]}>Full</Text>
            )}
          </View>
        </View>

        <ChevronRight color={DARK.secondaryText} size={18} />
      </TouchableOpacity>
    );
  };

  // Not signed in state
  if (!isSignedIn) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.headerSection}>
          <Text style={styles.title}>My Matches</Text>
          <Text style={styles.subtitle}>Your personal cricket schedule</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🏏</Text>
          <Text style={styles.emptyTitle}>Sign in to track matches</Text>
          <Text style={styles.emptySubtitle}>See your upcoming and past games in one place</Text>
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.push('/auth' as any)}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  const totalUpcoming = upcomingGames.length;
  const totalPast = pastGames.length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.headerSection}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>My Matches</Text>
            <Text style={styles.subtitle}>Your personal cricket schedule</Text>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications && unreadCount > 0) markAllRead();
            }}
          >
            <Bell color={showNotifications ? DARK.green : DARK.secondaryText} size={22} />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary bar */}
      {totalUpcoming > 0 && (
        <View style={styles.summaryBar}>
          <Calendar color={DARK.green} size={16} />
          <Text style={styles.summaryText}>
            {totalUpcoming} upcoming {totalUpcoming === 1 ? 'match' : 'matches'}
          </Text>
        </View>
      )}

      {/* Tab Switcher */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'upcoming' && styles.tabActive]}
          onPress={() => setSelectedTab('upcoming')}
        >
          <Text style={[styles.tabText, selectedTab === 'upcoming' && styles.tabTextActive]}>
            Upcoming
          </Text>
          {totalUpcoming > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{totalUpcoming}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'past' && styles.tabActive]}
          onPress={() => setSelectedTab('past')}
        >
          <Text style={[styles.tabText, selectedTab === 'past' && styles.tabTextActive]}>
            Past
          </Text>
          {totalPast > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: DARK.cardBorder }]}>
              <Text style={[styles.tabBadgeText, { color: DARK.secondaryText }]}>{totalPast}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Match List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DARK.green} />}
      >
        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={DARK.green} />
            <Text style={styles.emptySubtitle}>Loading matches...</Text>
          </View>
        ) : selectedTab === 'upcoming' ? (
          upcomingGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📅</Text>
              <Text style={styles.emptyTitle}>No upcoming matches</Text>
              <Text style={styles.emptySubtitle}>Join or host a match from the Home tab</Text>
              <TouchableOpacity
                style={styles.browseButton}
                onPress={() => router.push('/(tabs)/' as any)}
              >
                <Text style={styles.browseButtonText}>Browse Games</Text>
              </TouchableOpacity>
            </View>
          ) : (
            upcomingGames.map((game) => (
              <MatchCard key={game.id} game={game} showRelative={true} />
            ))
          )
        ) : (
          pastGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏏</Text>
              <Text style={styles.emptyTitle}>No past matches</Text>
              <Text style={styles.emptySubtitle}>Your match history will appear here</Text>
            </View>
          ) : (
            pastGames.map((game) => (
              <MatchCard key={game.id} game={game} showRelative={false} />
            ))
          )
        )}

        {/* Notifications Panel */}
        {showNotifications && (
          <View style={styles.notificationsPanel}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifHeaderTitle}>Notifications</Text>
              {notifications.length > 0 && (
                <TouchableOpacity onPress={markAllRead}>
                  <Text style={styles.markReadText}>Mark all read</Text>
                </TouchableOpacity>
              )}
            </View>
            {notifications.length === 0 ? (
              <View style={styles.notifEmpty}>
                <Bell color={DARK.secondaryText} size={28} />
                <Text style={styles.notifEmptyText}>No notifications yet</Text>
              </View>
            ) : (
              notifications.map(n => (
                <TouchableOpacity
                  key={n.id}
                  style={[styles.notifItem, !n.read && styles.notifItemUnread]}
                  activeOpacity={0.7}
                  onPress={() => n.game_id && router.push(`/game/${n.game_id}` as any)}
                >
                  <View style={styles.notifIcon}>
                    {getNotificationIcon(n.type)}
                  </View>
                  <View style={styles.notifContent}>
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    <Text style={styles.notifBody} numberOfLines={2}>{n.body}</Text>
                    <Text style={styles.notifTime}>{notificationTimeAgo(n.created_at)}</Text>
                  </View>
                  {!n.read && <View style={styles.unreadDot} />}
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: DARK.red,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: DARK.card,
  },
  bellBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.green,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 28,
    paddingBottom: 12,
    gap: 6,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: DARK.green,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  tabTextActive: {
    color: DARK.text,
  },
  tabBadge: {
    backgroundColor: DARK.green,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  // Compact match card
  matchCard: {
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
  },
  matchCardLeft: {
    flex: 1,
  },
  matchCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  matchSport: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.green,
  },
  hostBadge: {
    backgroundColor: DARK.green + '22',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  hostBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.green,
  },
  formatTag: {
    backgroundColor: DARK.green + '22',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  formatTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: DARK.green,
  },
  matchInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  matchInfoText: {
    fontSize: 13,
    color: DARK.secondaryText,
    fontWeight: '500',
  },
  spotsText: {
    fontSize: 12,
    fontWeight: '600',
    color: DARK.orange,
    marginLeft: 8,
  },

  // Empty states
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DARK.text,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
    textAlign: 'center',
  },
  browseButton: {
    backgroundColor: DARK.green,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  browseButtonText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '700',
  },
  signInButton: {
    backgroundColor: DARK.green,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 24,
  },
  signInButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },

  // Notifications panel
  notificationsPanel: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    overflow: 'hidden',
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  notifHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.text,
  },
  markReadText: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK.green,
  },
  notifEmpty: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  notifEmptyText: {
    fontSize: 14,
    color: DARK.secondaryText,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
    gap: 12,
  },
  notifItemUnread: {
    backgroundColor: DARK.green + '08',
  },
  notifIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  notifContent: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.text,
    marginBottom: 2,
  },
  notifBody: {
    fontSize: 13,
    color: DARK.secondaryText,
    lineHeight: 18,
  },
  notifTime: {
    fontSize: 11,
    color: DARK.secondaryText,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DARK.green,
    marginTop: 6,
  },
});
