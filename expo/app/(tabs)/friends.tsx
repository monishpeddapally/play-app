import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users } from 'lucide-react-native';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

export default function FriendsScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        <Text style={styles.subtitle}>Connect with cricket players</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Users color={DARK.green} size={48} strokeWidth={1.5} />
        </View>
        <Text style={styles.comingTitle}>Coming Soon</Text>
        <Text style={styles.comingText}>
          Add friends, build your cricket crew, and get notified when they host or join games.
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>In Development</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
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
    marginTop: 4,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingBottom: 80,
  },
  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: DARK.green + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  comingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: DARK.text,
    marginBottom: 10,
  },
  comingText: {
    fontSize: 15,
    color: DARK.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  badge: {
    backgroundColor: DARK.green + '20',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: DARK.green + '40',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.green,
  },
});
