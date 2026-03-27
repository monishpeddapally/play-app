import { View, Text, StyleSheet } from 'react-native';
import { GAMIFICATION_COLORS } from '@/utils/gamification';

interface Props {
  gamesToday: number;
  streak: number;
}

export default function GamificationDashboard({ gamesToday, streak }: Props) {
  return (
    <View style={styles.container}>
      {/* Games Today Card */}
      <View style={styles.card}>
        <View style={[styles.iconCircle, { backgroundColor: GAMIFICATION_COLORS.xpGreen + '18' }]}>
          <Text style={styles.iconEmoji}>🎮</Text>
        </View>
        <Text style={styles.statNumber}>{gamesToday}</Text>
        <Text style={styles.statLabel}>games today</Text>
      </View>

      {/* Streak Card */}
      <View style={styles.card}>
        <View style={[styles.iconCircle, { backgroundColor: GAMIFICATION_COLORS.streakOrange + '18' }]}>
          <Text style={styles.iconEmoji}>🔥</Text>
        </View>
        <Text style={[styles.statNumber, streak > 0 && { color: GAMIFICATION_COLORS.streakOrange }]}>
          {streak}
        </Text>
        <Text style={styles.statLabel}>day streak</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconEmoji: {
    fontSize: 20,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1C1C1E',
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 2,
  },
});
