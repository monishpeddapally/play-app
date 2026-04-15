import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
};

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

              // Delete user's data in dependency order
              await supabase.from('reliability_events').delete().eq('user_id', user.id);
              await supabase.from('notifications').delete().eq('user_id', user.id);
              await supabase.from('game_participants').delete().eq('user_id', user.id);
              await supabase.from('game_requests').delete().eq('user_id', user.id);
              // Delete games created by user
              await supabase.from('games').delete().eq('creator_id', user.id);
              // Delete user account
              await supabase.from('users').delete().eq('id', user.id);

              safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
              showAlert('Account Deleted', 'Your account has been permanently deleted.');
              signOut();
            } catch (error: any) {
              console.error('Delete account error:', error);
              showAlert('Error', 'Failed to delete account. Please contact support.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DANGER ZONE</Text>
          <Text style={styles.sectionDescription}>
            These actions are permanent and cannot be undone.
          </Text>

          <TouchableOpacity
            style={styles.deleteAccountButton}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Heavy);
              handleDeleteAccount();
            }}
          >
            <View style={styles.deleteIconContainer}>
              <Trash2 size={20} color={DARK.red} />
            </View>
            <View style={styles.deleteTextContainer}>
              <Text style={styles.deleteAccountLabel}>Delete Account</Text>
              <Text style={styles.deleteAccountSubtitle}>
                Permanently delete your account and all data
              </Text>
            </View>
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
    backgroundColor: DARK.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DARK.text,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginBottom: 16,
    lineHeight: 20,
  },
  deleteAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.red + '15',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DARK.red + '30',
  },
  deleteIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: DARK.red + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  deleteAccountLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.red,
    marginBottom: 2,
  },
  deleteAccountSubtitle: {
    fontSize: 13,
    color: DARK.secondaryText,
  },
});
