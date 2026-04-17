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
import { Clock, MapPin, Users, ChevronRight, Bell, UserPlus, UserMinus, CheckCircle, XCircle } from 'lucide-react-native';
import { Haptics } from '@/lib/haptics';
import { router } from 'expo-router';
import { toLocalDateString } from '@/lib/date-utils';
import { formatLabel } from '@/lib/format-labels';

import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { useUser } from '@/providers/UserProvider';
import { supabase } from '@/lib/supabase-client';
import { Game } from '@/types';
import { Colors, Typography, Spacing, Layout, CommonStyles } from '@/lib/design-system';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  game_id?: string;
  read: boolean;
  created_at: string;
}

function relativeDate(dateStr: string, timeStr?: string): string {
  const today = new Date();
  const todayStr = toLocalDateString(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toLocalDateString(tomorrow);

  if (dateStr === todayStr) return timeStr ? `Today · ${timeStr}` : 'Today';
  if (dateStr === tomorrowStr) return timeStr ? `Tomorrow · ${timeStr}` : 'Tomorrow';

  const diffMs = new Date(dateStr).getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays > 0 && diffDays <= 6) {
    const dayName = new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' });
    return timeStr ? `${dayName} · ${timeStr}` : `In ${diffDays} days`;
  }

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
  const { myCreatedGames, myJoinedGames, isLoading, isGameCreator, refreshGames } = useGames();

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

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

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
      case 'join_request': return <UserPlus color={Colors.tint} size={16} />;
      case 'request_approved': return <CheckCircle color={Colors.tint} size={16} />;
      case 'request_rejected': return <XCircle color={Colors.red} size={16} />;
      case 'player_left': return <UserMinus color={Colors.orange} size={16} />;
      default: return <Bell color={Colors.secondaryLabel} size={16} />;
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

  const allMyGames = useMemo(() => {
    const all = [...myCreatedGames, ...myJoinedGames];
    const seen = new Set<string>();
    return all.filter(g => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  }, [myCreatedGames, myJoinedGames]);

  const { upcomingGames, pastGames } = useMemo(() => {
    const upcoming = allMyGames
      .filter(g => g.date >= todayStr && g.status !== 'cancelled')
      .sort((a, b) => a.date === b.date ? a.start_time.localeCompare(b.start_time) : a.date.localeCompare(b.date));
    const past = allMyGames
      .filter(g => g.date < todayStr || g.status === 'completed' || g.status === 'cancelled')
      .sort((a, b) => b.date.localeCompare(a.date));
    return { upcomingGames: upcoming, pastGames: past };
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

  // Compact row — Apple list style
  const MatchRow = ({ game, isPast = false }: { game: Game; isPast?: boolean }) => {
    const isHost = isGameCreator(game.id);
    const spotsLeft = game.max_players - game.current_players;
    const isFull = spotsLeft <= 0;

    return (
      <TouchableOpacity style={styles.matchRow} activeOpacity={0.6} onPress={() => handleGamePress(game)}>
        <View style={styles.matchContent}>
          <View style={styles.matchHeader}>
            <Text style={styles.matchTitle}>{formatLabel(game.format)}</Text>
            {isHost && (
              <View style={styles.hostPill}>
                <Text style={styles.hostPillText}>Hosting</Text>
              </View>
            )}
          </View>

          <Text style={styles.matchDetail}>
            {isPast ? relativePast(game.date) : relativeDate(game.date, game.start_time)}
            {' · '}
            {game.venue_name || 'Venue TBD'}
          </Text>

          <Text style={styles.matchMeta}>
            {isPast
              ? `${game.current_players} players`
              : `${game.current_players}/${game.max_players} joined`}
            {!isPast && !isFull ? `  ·  ${spotsLeft} open` : ''}
            {!isPast && isFull ? '  ·  Full' : ''}
          </Text>
        </View>

        <ChevronRight color={Colors.tertiaryLabel} size={16} />
      </TouchableOpacity>
    );
  };

  if (!isSignedIn) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.headerSection}>
          <Text style={styles.largeTitle}>My Matches</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🏏</Text>
          <Text style={styles.emptyTitle}>Sign in to track matches</Text>
          <Text style={styles.emptySubtitle}>See your upcoming and past games in one place</Text>
          <TouchableOpacity style={[CommonStyles.primaryButton, { paddingHorizontal: 32, marginTop: 20, height: 44 }]} onPress={() => router.push('/auth' as any)}>
            <Text style={CommonStyles.primaryButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  const totalUpcoming = upcomingGames.length;
  const totalPast = pastGames.length;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Large Title + Bell */}
      <View style={styles.headerSection}>
        <View style={styles.headerRow}>
          <Text style={styles.largeTitle}>My Matches</Text>
          <TouchableOpacity
            onPress={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications && unreadCount > 0) markAllRead();
            }}
          >
            <Bell color={showNotifications ? Colors.tint : Colors.secondaryLabel} size={22} />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Switcher — Apple underline style */}
      <View style={styles.tabsContainer}>
        {(['upcoming', 'past'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, selectedTab === tab && styles.tabActive]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.tabTextActive]}>
              {tab === 'upcoming' ? 'Upcoming' : 'Past'}
            </Text>
            {(tab === 'upcoming' ? totalUpcoming : totalPast) > 0 && (
              <View style={[styles.tabBadge, tab === 'past' && { backgroundColor: Colors.elevatedBg }]}>
                <Text style={[styles.tabBadgeText, tab === 'past' && { color: Colors.secondaryLabel }]}>
                  {tab === 'upcoming' ? totalUpcoming : totalPast}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.tint} />}
      >
        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.tint} />
            <Text style={styles.emptySubtitle}>Loading matches...</Text>
          </View>
        ) : selectedTab === 'upcoming' ? (
          upcomingGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📅</Text>
              <Text style={styles.emptyTitle}>No upcoming matches</Text>
              <Text style={styles.emptySubtitle}>Join or host a match from the Home tab</Text>
              <TouchableOpacity style={[CommonStyles.primaryButton, { paddingHorizontal: 24, marginTop: 20, height: 44 }]} onPress={() => router.push('/(tabs)/' as any)}>
                <Text style={CommonStyles.primaryButtonText}>Browse Games</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.listContainer}>
              {upcomingGames.map((game, i) => (
                <View key={game.id}>
                  {i > 0 && <View style={styles.rowSeparator} />}
                  <MatchRow game={game} />
                </View>
              ))}
            </View>
          )
        ) : (
          pastGames.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏏</Text>
              <Text style={styles.emptyTitle}>No past matches</Text>
              <Text style={styles.emptySubtitle}>Your match history will appear here</Text>
            </View>
          ) : (
            <View style={styles.listContainer}>
              {pastGames.map((game, i) => (
                <View key={game.id}>
                  {i > 0 && <View style={styles.rowSeparator} />}
                  <MatchRow game={game} isPast />
                </View>
              ))}
            </View>
          )
        )}

        {/* Notifications Panel */}
        {showNotifications && (
          <View style={[styles.listContainer, { marginTop: Spacing.lg }]}>
            <View style={[styles.notifHeader]}>
              <Text style={{ ...Typography.headline, color: Colors.label }}>Notifications</Text>
              {notifications.length > 0 && (
                <TouchableOpacity onPress={markAllRead}>
                  <Text style={{ ...Typography.footnote, color: Colors.tint }}>Mark all read</Text>
                </TouchableOpacity>
              )}
            </View>
            {notifications.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
                <Bell color={Colors.secondaryLabel} size={24} />
                <Text style={{ ...Typography.footnote, color: Colors.secondaryLabel }}>No notifications yet</Text>
              </View>
            ) : (
              notifications.map((n, i) => (
                <View key={n.id}>
                  {i > 0 && <View style={styles.rowSeparator} />}
                  <TouchableOpacity
                    style={[styles.notifRow, !n.read && styles.notifRowUnread]}
                    activeOpacity={0.6}
                    onPress={() => n.game_id && router.push(`/game/${n.game_id}` as any)}
                  >
                    <View style={styles.notifIcon}>
                      {getNotificationIcon(n.type)}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ ...Typography.footnote, fontWeight: '600', color: Colors.label }}>{n.title}</Text>
                      <Text style={{ ...Typography.caption1, color: Colors.secondaryLabel }} numberOfLines={2}>{n.body}</Text>
                      <Text style={{ ...Typography.caption2, color: Colors.tertiaryLabel, marginTop: 2 }}>{notificationTimeAgo(n.created_at)}</Text>
                    </View>
                    {!n.read && <View style={styles.unreadDot} />}
                  </TouchableOpacity>
                </View>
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
  screen: { flex: 1, backgroundColor: Colors.bg },
  headerSection: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  largeTitle: { ...Typography.largeTitle, color: Colors.label },
  bellBadge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.red, borderRadius: 8, minWidth: 16, height: 16,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3,
  },
  bellBadgeText: { ...Typography.caption2, fontWeight: '700', color: '#FFF' },

  // Tabs
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.separator,
    paddingTop: Spacing.sm,
  },
  tab: {
    flexDirection: 'row', alignItems: 'center',
    marginRight: 28, paddingBottom: 10, gap: 6,
  },
  tabActive: {
    borderBottomWidth: 2, borderBottomColor: Colors.tint,
  },
  tabText: { ...Typography.subheadline, fontWeight: '500', color: Colors.secondaryLabel },
  tabTextActive: { color: Colors.label, fontWeight: '600' },
  tabBadge: {
    backgroundColor: Colors.tint, borderRadius: 10,
    minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 5,
  },
  tabBadgeText: { ...Typography.caption2, fontWeight: '600', color: '#000' },

  scrollContent: { paddingTop: Spacing.md },
  listContainer: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },

  // Match row
  matchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: Layout.screenPadding,
  },
  matchContent: { flex: 1, gap: 2 },
  matchHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  matchTitle: { ...Typography.headline, color: Colors.label },
  hostPill: {
    backgroundColor: Colors.tintMuted, borderRadius: 5,
    paddingHorizontal: 7, paddingVertical: 1,
  },
  hostPillText: { ...Typography.caption2, color: Colors.tint, fontWeight: '500' },
  matchDetail: { ...Typography.footnote, color: Colors.secondaryLabel },
  matchMeta: { ...Typography.caption1, color: Colors.tertiaryLabel },

  // Empty
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { ...Typography.headline, color: Colors.label, marginTop: 8 },
  emptySubtitle: { ...Typography.footnote, color: Colors.secondaryLabel, marginTop: 4, textAlign: 'center' },

  // Notifications
  notifHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: Layout.screenPadding,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.separator,
  },
  notifRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingVertical: 12, paddingHorizontal: Layout.screenPadding, gap: 10,
  },
  notifRowUnread: { backgroundColor: Colors.tintMuted },
  notifIcon: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: Colors.bg, justifyContent: 'center', alignItems: 'center', marginTop: 2,
  },
  unreadDot: {
    width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.tint, marginTop: 6,
  },
});
