import { View, Text, StyleSheet } from 'react-native';
import { BADGE_COLORS, BADGE_LABELS, BadgeLevel } from '@/constants/karma';
import { computeLevel } from '@/utils/gamification';

interface Props {
  totalPoints: number;
  nextBadgeThreshold: number | null;
  progressPercent: number;
  currentBadge: BadgeLevel;
  nextBadge: BadgeLevel | null;
}

export default function XPProgressBar({
  totalPoints,
  nextBadgeThreshold,
  progressPercent,
  currentBadge,
  nextBadge,
}: Props) {
  const level = computeLevel(totalPoints);
  const barColor = nextBadge ? BADGE_COLORS[nextBadge] : BADGE_COLORS[currentBadge];
  const clampedProgress = Math.min(100, Math.max(0, progressPercent));

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.levelContainer}>
          <Text style={styles.levelLabel}>Level {level}</Text>
        </View>
        <Text style={styles.xpText}>
          {totalPoints.toLocaleString()} / {nextBadgeThreshold?.toLocaleString() || '∞'} XP
        </Text>
      </View>
      <View style={styles.barBackground}>
        <View
          style={[
            styles.barFill,
            { width: `${clampedProgress}%`, backgroundColor: barColor },
          ]}
        />
      </View>
      <View style={styles.bottomRow}>
        <Text style={[styles.badgeLabel, { color: BADGE_COLORS[currentBadge] }]}>
          {BADGE_LABELS[currentBadge]}
        </Text>
        {nextBadge && (
          <Text style={[styles.badgeLabel, { color: BADGE_COLORS[nextBadge], opacity: 0.6 }]}>
            {BADGE_LABELS[nextBadge]}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  levelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  levelLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  xpText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
  },
  barBackground: {
    height: 10,
    backgroundColor: '#E8E8ED',
    borderRadius: 5,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  badgeLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
