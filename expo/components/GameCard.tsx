import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { MapPin, Clock, ChevronRight } from 'lucide-react-native';
import { Game } from '@/types';
import { toLocalDateString } from '@/lib/date-utils';
import { FORMAT_LABELS_SHORT } from '@/lib/format-labels';
import { Colors, Typography, Spacing, Layout } from '@/lib/design-system';

interface Props {
  game: Game;
  isJoined: boolean;
  isCreator: boolean;
  onPress: () => void;
  onAction?: () => void;
  isPending?: boolean;
  isPast?: boolean;
}

export default function GameCard({
  game,
  isJoined,
  isCreator,
  onPress,
  isPending = false,
  isPast = false,
}: Props) {
  const spotsLeft = game.max_players - game.current_players;
  const isFull = spotsLeft <= 0;

  const formatDate = (dateStr: string) => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(new Date(Date.now() + 86400000));
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatLbl = game.format ? (FORMAT_LABELS_SHORT[game.format] || game.format) : 'Cricket';

  // Apple-style: clean hierarchy — title · subtitle · detail
  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.6}
      onPress={onPress}
    >
      <View style={styles.content}>
        {/* Primary: Format + Overs */}
        <Text style={styles.title} numberOfLines={1}>
          {formatLbl}
          {game.custom_overs ? ` · ${game.custom_overs} Overs` : ''}
          {game.players_per_side ? ` · ${game.players_per_side}v${game.players_per_side}` : ''}
        </Text>

        {/* Venue */}
        <View style={styles.detailRow}>
          <MapPin color={Colors.secondaryLabel} size={13} />
          <Text style={styles.detailText} numberOfLines={1}>
            {game.venue_name || 'Venue TBD'}
          </Text>
        </View>

        {/* Date + Time */}
        <View style={styles.detailRow}>
          <Clock color={Colors.secondaryLabel} size={13} />
          <Text style={styles.detailText}>
            {formatDate(game.date)} · {game.start_time}
          </Text>
        </View>

        {/* Players — simple fraction, Apple Sports style */}
        <View style={styles.metaRow}>
          <Text style={styles.playersText}>
            {isPast
              ? `${game.current_players} players`
              : `${game.current_players}/${game.max_players} joined`}
          </Text>
          {!isPast && !isFull && (
            <Text style={styles.spotsText}>{spotsLeft} open</Text>
          )}
          {!isPast && isFull && (
            <Text style={styles.fullText}>Full</Text>
          )}
          {(isJoined || isCreator) && (
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>
                {isCreator ? 'Hosting' : 'Joined'}
              </Text>
            </View>
          )}
        </View>
      </View>

      <ChevronRight color={Colors.tertiaryLabel} size={16} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Layout.screenPadding,
    backgroundColor: Colors.cardBg,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...Typography.headline,
    color: Colors.label,
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  playersText: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
  },
  spotsText: {
    ...Typography.footnote,
    color: Colors.tint,
    fontWeight: '500',
  },
  fullText: {
    ...Typography.footnote,
    color: Colors.orange,
    fontWeight: '500',
  },
  statusPill: {
    backgroundColor: Colors.tintMuted,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusPillText: {
    ...Typography.caption2,
    color: Colors.tint,
    fontWeight: '500',
  },
});
