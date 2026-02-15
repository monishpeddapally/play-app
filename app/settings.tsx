import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';

import Colors from '@/constants/colors';
import { useUser } from '@/providers/UserProvider';
import { supabase } from '@/lib/supabase-client';

export default function SettingsScreen() {
  const { user, signOut } = useUser();

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This will permanently delete:\n\n• Your profile and stats\n• All your bookings\n• Your venue data (if venue owner)\n\nThis action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!user?.id) return;

              // Delete user's bookings
              await supabase.from('bookings').delete().eq('user_id', user.id);

              // If venue owner, delete their venues and slots
              if (user.role === 'venue_owner') {
                const { data: venues } = await supabase
                  .from('venues')
                  .select('id')
                  .eq('owner_id', user.id);

                if (venues) {
                  for (const venue of venues) {
                    await supabase.from('venue_slots').delete().eq('venue_id', venue.id);
                  }
                  await supabase.from('venues').delete().eq('owner_id', user.id);
                }
              }

              // Delete user account
              await supabase.from('users').delete().eq('id', user.id);

              safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Account Deleted', 'Your account has been permanently deleted.');
              signOut();
            } catch (error: any) {
              console.error('Delete account error:', error);
              Alert.alert('Error', 'Failed to delete account. Please contact support.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Danger Zone</Text>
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
              <Trash2 size={20} color="#EF4444" />
            </View>
            <View style={styles.deleteTextContainer}>
              <Text style={styles.deleteAccountLabel}>Delete Account</Text>
              <Text style={styles.deleteAccountSubtitle}>
                Permanently delete your account and all data
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginBottom: 16,
    lineHeight: 20,
  },
  deleteAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EF4444',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  deleteIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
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
    color: '#EF4444',
    marginBottom: 2,
  },
  deleteAccountSubtitle: {
    fontSize: 13,
    color: '#DC2626',
  },
  bottomSpacing: {
    height: 120,
  },
});
