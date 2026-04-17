import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users } from 'lucide-react-native';
import { Colors, Typography, Spacing, Layout } from '@/lib/design-system';

export default function FriendsScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.largeTitle}>Friends</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Users color={Colors.tint} size={40} strokeWidth={1.5} />
        </View>
        <Text style={styles.comingTitle}>Coming Soon</Text>
        <Text style={styles.comingText}>
          Add friends, build your cricket crew, and get notified when they host or join games.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  header: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  largeTitle: { ...Typography.largeTitle, color: Colors.label },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 40, paddingBottom: 80,
  },
  iconContainer: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.tintMuted,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.tintGlass,
  },
  comingTitle: { ...Typography.title2, color: Colors.label, marginBottom: 8 },
  comingText: {
    ...Typography.subheadline, color: Colors.secondaryLabel,
    textAlign: 'center', lineHeight: 22,
  },
});
