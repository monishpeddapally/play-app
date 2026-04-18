import { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Share2,
  Home,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Zap,
  CircleHelp,
} from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { supabase } from '@/lib/supabase-client';
import { formatLabel, BALL_LABELS, SKILL_LABELS } from '@/lib/format-labels';
import { parseGameDateTime } from '@/lib/date-utils';
import { Game } from '@/types';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  greenDim: 'rgba(0, 208, 132, 0.15)',
};

// Public share host. Deployed to Vercel and hands off to the app via deep
// link when opened on a device that already has Play installed. Keep this
// in sync with the vercel project name below.
const SHARE_BASE = 'https://play-cricket-share.vercel.app';

const mapGame = (g: any): Game => ({
  id: g.id,
  creator_id: g.creator_id,
  venue_id: g.venue_id,
  venue_name: g.venues?.name || g.venue_name,
  venue_address: g.venue_address,
  venue_location: g.venues?.location || g.venue_location,
  venue_image: null,
  sport: g.sport || 'Cricket',
  format: g.format,
  custom_overs: g.custom_overs,
  players_per_side: g.players_per_side,
  ball_type: g.ball_type,
  date: g.date,
  start_time: g.start_time,
  end_time: g.end_time,
  max_players: g.max_players,
  current_players: g.current_players,
  spots_total: g.spots_total,
  spots_filled: g.spots_filled,
  skill_level: g.skill_level,
  price_per_player: g.price_per_player,
  status: g.status,
  description: g.description,
  notes: g.notes,
  equipment_provided: g.equipment_provided,
  equipment_required: g.equipment_required,
  auto_approve: !!g.auto_approve,
  team_a_runs: g.team_a_runs,
  team_b_runs: g.team_b_runs,
  winning_team: g.winning_team,
  result_notes: g.result_notes,
  creator_name: g.users?.name || g.creator_name || 'Host',
  creator_avatar_id: g.users?.avatar_id || g.creator_avatar_id || null,
  created_at: g.created_at,
});

// Format a YYYY-MM-DD as "Sat, Apr 18" in the user's local timezone.
// parseGameDateTime builds a Date at local time so Intl picks the right day.
function formatNiceDate(dateStr?: string, startTime?: string): string {
  if (!dateStr) return '';
  try {
    const d = parseGameDateTime(dateStr, startTime || '12:00 PM');
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export default function GameCreatedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('games')
          .select('*, venues(name, location, image), users!games_creator_id_fkey(name, avatar_id)')
          .eq('id', id)
          .maybeSingle();
        if (!cancelled) {
          if (data && !error) setGame(mapGame(data));
          setLoading(false);
        }
      } catch (_) {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Pre-build the share URL and rich message. We include enough context that
  // the share body is readable even if the recipient never clicks the link
  // (a must for WhatsApp/iMessage group chats where many players skim).
  const { shareUrl, shareMessage } = useMemo(() => {
    const url = `${SHARE_BASE}/g/${id}`;
    if (!game) return { shareUrl: url, shareMessage: url };

    const niceDate = formatNiceDate(game.date, game.start_time);
    const lines = [
      `Cricket match on ${niceDate} at ${game.start_time}`,
      game.venue_name ? `Venue: ${game.venue_name}` : null,
      game.format ? `Format: ${formatLabel(game.format)}${game.custom_overs ? ` (${game.custom_overs} overs)` : ''}` : null,
      game.ball_type ? `Ball: ${BALL_LABELS[game.ball_type] || game.ball_type}` : null,
      `Spots: ${game.spots_filled}/${game.spots_total || game.max_players}`,
      '',
      `Join here: ${url}`,
    ].filter(Boolean) as string[];
    return { shareUrl: url, shareMessage: lines.join('\n') };
  }, [game, id]);

  const handleShare = async () => {
    try {
      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
      await Share.share(
        {
          message: shareMessage,
          // iOS also honors `url` independently from message for AirDrop etc.
          url: Platform.OS === 'ios' ? shareUrl : undefined,
          title: 'Join my cricket match on Play',
        },
        {
          subject: 'Join my cricket match on Play',
          dialogTitle: 'Share match',
        },
      );
    } catch (_) {
      // user cancelled share sheet — no-op
    }
  };

  const handleViewMatch = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    // Replace so back-button doesn't land on the confirmation screen again.
    router.replace(`/game/${id}` as any);
  };

  const handleGoHome = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/(tabs)' as any);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={DARK.green} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Success hero */}
        <View style={styles.hero}>
          <View style={styles.checkCircle}>
            <Check color={DARK.green} size={44} strokeWidth={3} />
          </View>
          <Text style={styles.heroTitle}>Match created</Text>
          <Text style={styles.heroSubtitle}>
            Share the link to fill the remaining spots.
          </Text>
        </View>

        {/* Match summary card */}
        {game && (
          <View style={styles.card}>
            {game.venue_name && (
              <View style={styles.row}>
                <MapPin color={DARK.green} size={18} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.rowLabel}>Venue</Text>
                  <Text style={styles.rowValue} numberOfLines={2}>
                    {game.venue_name}
                  </Text>
                  {game.venue_address && (
                    <Text style={styles.rowSub} numberOfLines={2}>
                      {game.venue_address}
                    </Text>
                  )}
                </View>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.row}>
              <CalendarIcon color={DARK.green} size={18} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowLabel}>Date</Text>
                <Text style={styles.rowValue}>
                  {formatNiceDate(game.date, game.start_time)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <Clock color={DARK.green} size={18} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowLabel}>Start time</Text>
                <Text style={styles.rowValue}>{game.start_time}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <Users color={DARK.green} size={18} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowLabel}>Players</Text>
                <Text style={styles.rowValue}>
                  {game.spots_filled}/{game.spots_total || game.max_players} spots filled
                  {game.players_per_side ? ` \u00b7 ${game.players_per_side} a side` : ''}
                </Text>
              </View>
            </View>

            {(game.format || game.ball_type) && (
              <>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <Zap color={DARK.green} size={18} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.rowLabel}>Format</Text>
                    <Text style={styles.rowValue}>
                      {game.format ? formatLabel(game.format) : 'Cricket'}
                      {game.custom_overs ? ` \u00b7 ${game.custom_overs} overs` : ''}
                      {game.ball_type ? ` \u00b7 ${BALL_LABELS[game.ball_type] || game.ball_type} ball` : ''}
                    </Text>
                  </View>
                </View>
              </>
            )}

            {game.skill_level && (
              <>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <CircleHelp color={DARK.green} size={18} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.rowLabel}>Skill level</Text>
                    <Text style={styles.rowValue}>
                      {SKILL_LABELS[game.skill_level] || game.skill_level}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        )}

        {/* Primary share CTA */}
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShare}
          activeOpacity={0.85}
        >
          <Share2 color="#0F1419" size={20} />
          <Text style={styles.shareButtonText}>Share this match</Text>
        </TouchableOpacity>

        {/* Secondary actions */}
        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleViewMatch}
            activeOpacity={0.85}
          >
            <Text style={styles.secondaryText}>View match</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleGoHome}
            activeOpacity={0.85}
          >
            <Home color={DARK.text} size={16} />
            <Text style={[styles.secondaryText, { marginLeft: 6 }]}>Home</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footerNote}>
          The link works even if the person doesn&apos;t have Play installed.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 28,
  },
  checkCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: DARK.greenDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: DARK.text,
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 15,
    color: DARK.secondaryText,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: DARK.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    padding: 16,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  rowLabel: {
    fontSize: 12,
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rowValue: {
    fontSize: 15,
    color: DARK.text,
    fontWeight: '600',
    lineHeight: 20,
  },
  rowSub: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginTop: 2,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: DARK.cardBorder,
    marginVertical: 12,
    marginLeft: 30,
  },
  shareButton: {
    backgroundColor: DARK.green,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 14,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1419',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: DARK.card,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  footerNote: {
    fontSize: 12,
    color: DARK.secondaryText,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 17,
  },
});
