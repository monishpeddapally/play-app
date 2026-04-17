import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, Trash2, ChevronRight } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

export default function SettingsScreen() {
  const { user, signOut } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const handleDeleteAccount = async () => {
    showAlert(
      'Delete Account',
      'Are you sure? This will permanently delete:\n\n• Your profile and stats\n• All your match history\n• Your game data\n\nThis action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!user?.id) return;

              await supabase.from('reliability_events').delete().eq('user_id', user.id);
              await supabase.from('notifications').delete().eq('user_id', user.id);
              await supabase.from('game_participants').delete().eq('user_id', user.id);
              await supabase.from('game_requests').delete().eq('user_id', user.id);
              await supabase.from('games').delete().eq('creator_id', user.id);
              await supabase.from('users').delete().eq('id', user.id);

              safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
              showAlert('Account Deleted', 'Your account has been permanently deleted.');
              signOut();
            } catch (error: any) {
              console.warn('Delete account error:', error);
              showAlert('Error', 'Failed to delete account. Please contact support.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header — iOS 26 back chevron */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ChevronLeft color={Colors.tint} size={22} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Danger Zone Section */}
        <Text style={styles.sectionLabel}>DANGER ZONE</Text>
        <View style={styles.glassCard}>
          <TouchableOpacity
            style={styles.deleteRow}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Heavy);
              handleDeleteAccount();
            }}
          >
            <Trash2 size={18} color={Colors.red} />
            <View style={styles.deleteTextContainer}>
              <Text style={styles.deleteLabel}>Delete Account</Text>
              <Text style={styles.deleteSubtitle}>Permanently delete your account and all data</Text>
            </View>
            <ChevronRight size={16} color={Colors.tertiaryLabel} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    ...Typography.body,
    color: Colors.tint,
  },
  headerTitle: {
    ...Typography.headline,
    color: Colors.label,
  },

  // Section
  sectionLabel: {
    ...Typography.footnote,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    textTransform: 'uppercase',
    paddingHorizontal: Layout.screenPadding + 4,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.sm,
  },

  // Glass card
  glassCard: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },

  // Delete row — inside grouped card, iOS Settings style
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: Layout.screenPadding,
    minHeight: 44,
    gap: 12,
  },
  deleteTextContainer: {
    flex: 1,
  },
  deleteLabel: {
    ...Typography.body,
    color: Colors.red,
  },
  deleteSubtitle: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },
});
