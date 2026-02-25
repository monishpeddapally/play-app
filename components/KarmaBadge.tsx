import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { BADGE_COLORS, BADGE_LABELS, BadgeLevel } from '@/constants/karma';

const BADGE_ICONS: Record<BadgeLevel, string> = {
  rookie: '⭐',
  player: '⚡',
  champion: '🔥',
  legend: '🏆',
  mvp: '👑',
};

interface Props {
  badge: BadgeLevel;
  points: number;
  size?: 'small' | 'medium';
  onPress?: () => void;
}

export default function KarmaBadge({ badge, points, size = 'small', onPress }: Props) {
  const color = BADGE_COLORS[badge];
  const isSmall = size === 'small';

  const content = (
    <View style={[styles.container, { backgroundColor: color + '18' }, isSmall && styles.containerSmall]}>
      <Text style={[styles.icon, isSmall && styles.iconSmall]}>{BADGE_ICONS[badge]}</Text>
      <Text style={[styles.label, { color }, isSmall && styles.labelSmall]}>
        {BADGE_LABELS[badge]}
      </Text>
      {!isSmall && (
        <Text style={[styles.points, { color: color + 'CC' }]}>
          {points.toLocaleString()} pts
        </Text>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },
  containerSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    gap: 3,
  },
  icon: {
    fontSize: 16,
  },
  iconSmall: {
    fontSize: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  labelSmall: {
    fontSize: 11,
    fontWeight: '700',
  },
  points: {
    fontSize: 12,
    fontWeight: '600',
  },
});
