import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Settings,
  Edit3,
  X,
  Check,
  Shield,
  HelpCircle,
  ChevronRight,
  LogOut,
} from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { router, Href } from 'expo-router';

import { useUser } from '@/providers/UserProvider';
import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { validateEmail } from '@/utils/emailValidation';
import { ROLE_LABELS, BATTING_LABELS, BOWLING_LABELS, FIELDING_LABELS, displayLabel } from '@/lib/format-labels';
import CricketAvatar from '@/components/CricketAvatar';
import AvatarPicker from '@/components/AvatarPicker';
import { AvatarId } from '@/types';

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

export default function ProfileScreen() {
  const { user, isGuest, signOut, updateProfile } = useUser();
  const { myCreatedGames, myJoinedGames } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  const totalGames = (myCreatedGames?.length || 0) + (myJoinedGames?.length || 0);
  const gamesPlayed = (user as any)?.games_played || totalGames;
  const reliabilityScore = (user as any)?.reliability_score ?? 100;
  const reliabilityColor = reliabilityScore >= 80 ? DARK.green : reliabilityScore >= 50 ? DARK.orange : DARK.red;

  const handleSave = async () => {
    if (!name.trim() || !email.trim()) {
      showAlert('Error', 'Please fill in all fields');
      return;
    }
    const validation = validateEmail(email.trim());
    if (!validation.isValid) {
      showAlert('Invalid Email', validation.error || 'Please enter a valid email address');
      return;
    }
    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
      showAlert('Updated', 'Profile saved successfully');
    } catch {
      showAlert('Error', 'Failed to update profile');
    }
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setIsEditing(false);
  };

  // Collect cricket detail tags
  const cricketTags: { label: string; value: string }[] = [];
  if ((user as any)?.primary_role) cricketTags.push({ label: 'Role', value: ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role });
  if ((user as any)?.batting_position) cricketTags.push({ label: 'Batting', value: displayLabel((user as any).batting_position, BATTING_LABELS) });
  if ((user as any)?.bowling_type) cricketTags.push({ label: 'Bowling', value: displayLabel((user as any).bowling_type, BOWLING_LABELS) });
  if ((user as any)?.fielding_position) cricketTags.push({ label: 'Fielding', value: displayLabel((user as any).fielding_position, FIELDING_LABELS) });

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.guestContainer}>
          <CricketAvatar size={80} />
          <Text style={styles.guestTitle}>Welcome to Play</Text>
          <Text style={styles.guestSubtitle}>Sign in to track your matches, build your cricket profile, and connect with players.</Text>
          <TouchableOpacity style={styles.signInButton} onPress={() => router.push('/auth' as Href)}>
            <Text style={styles.signInText}>Sign In</Text>
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Top bar with settings */}
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>Profile</Text>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => router.push('/settings' as Href)}
          >
            <Settings color={DARK.secondaryText} size={20} />
          </TouchableOpacity>
        </View>

        {/* Profile hero — centered avatar + name */}
        <View style={styles.heroSection}>
          <TouchableOpacity onPress={() => setShowAvatarPicker(true)} activeOpacity={0.7}>
            <CricketAvatar avatarId={user?.avatar_id} fallbackName={user?.name} size={88} />
            <View style={styles.editAvatarBadge}>
              <Edit3 color={DARK.text} size={11} />
            </View>
          </TouchableOpacity>

          {isEditing ? (
            <View style={styles.editForm}>
              <TextInput
                style={styles.editInput}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={DARK.secondaryText}
                textAlign="center"
              />
              <TextInput
                style={styles.editInput}
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={DARK.secondaryText}
                keyboardType="email-address"
                autoCapitalize="none"
                textAlign="center"
              />
              <View style={styles.editActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                  <X color={DARK.secondaryText} size={18} />
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Check color="#000" size={18} />
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setIsEditing(true)} activeOpacity={0.7}>
              <Text style={styles.heroName}>{user?.name || 'Player'}</Text>
              <Text style={styles.heroEmail}>{user?.email}</Text>
              {(user as any)?.primary_role && (
                <View style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>
                    {ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{gamesPlayed}</Text>
            <Text style={styles.statLabel}>Matches</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{myCreatedGames?.length || 0}</Text>
            <Text style={styles.statLabel}>Hosted</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={styles.reliabilityRow}>
              <Shield color={reliabilityColor} size={15} />
              <Text style={[styles.statValue, { color: reliabilityColor }]}>{reliabilityScore}%</Text>
            </View>
            <Text style={styles.statLabel}>Reliability</Text>
          </View>
        </View>

        {/* Cricket tags */}
        {cricketTags.length > 0 && (
          <View style={styles.tagsSection}>
            <Text style={styles.sectionLabel}>CRICKET PROFILE</Text>
            <View style={styles.tagsRow}>
              {cricketTags.map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagLabel}>{tag.label}</Text>
                  <Text style={styles.tagValue}>{tag.value}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Complete profile CTA */}
        {!(user as any)?.onboarding_completed && (
          <TouchableOpacity
            style={styles.completeProfileBtn}
            onPress={() => router.push('/onboarding' as Href)}
          >
            <Text style={styles.completeProfileText}>Complete Cricket Profile</Text>
            <ChevronRight color={DARK.green} size={18} />
          </TouchableOpacity>
        )}

        {/* Menu items */}
        <View style={styles.menuSection}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              showAlert('Help & Support', 'Need help? Contact us at:\n\nsupport@playapp.com\n\nWe typically respond within 24 hours.');
            }}
          >
            <View style={styles.menuIcon}>
              <HelpCircle color={DARK.text} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>Help & Support</Text>
              <Text style={styles.menuSubtitle}>support@playapp.com</Text>
            </View>
            <ChevronRight color={DARK.secondaryText} size={18} />
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => {
            showAlert('Sign Out', 'Are you sure you want to sign out?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Sign Out',
                style: 'destructive',
                onPress: async () => {
                  await signOut();
                  safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
                },
              },
            ]);
          }}
        >
          <LogOut color={DARK.red} size={18} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      <AvatarPicker
        visible={showAvatarPicker}
        currentAvatar={user?.avatar_id as AvatarId}
        onSelect={async (avatarId) => {
          try {
            await updateProfile({ avatar_id: avatarId } as any);
            safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
            setShowAvatarPicker(false);
          } catch {
            showAlert('Error', 'Failed to update avatar');
          }
        }}
        onClose={() => setShowAvatarPicker(false)}
      />
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },

  // Guest state
  guestContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingBottom: 80,
  },
  guestTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: DARK.text,
    marginTop: 20,
  },
  guestSubtitle: {
    fontSize: 15,
    color: DARK.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 28,
  },
  signInButton: {
    backgroundColor: DARK.green,
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 14,
  },
  signInText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  topBarTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Hero
  heroSection: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 24,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: DARK.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: DARK.bg,
  },
  heroName: {
    fontSize: 24,
    fontWeight: '700',
    color: DARK.text,
    textAlign: 'center',
    marginTop: 14,
  },
  heroEmail: {
    fontSize: 14,
    color: DARK.secondaryText,
    textAlign: 'center',
    marginTop: 4,
  },
  roleBadge: {
    alignSelf: 'center',
    backgroundColor: DARK.green + '20',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 10,
  },
  roleBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.green,
  },

  // Edit form
  editForm: {
    width: '100%',
    paddingHorizontal: 32,
    marginTop: 16,
    gap: 10,
  },
  editInput: {
    backgroundColor: DARK.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: DARK.text,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: DARK.card,
    gap: 6,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 6,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    marginHorizontal: 16,
    borderRadius: 16,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: DARK.cardBorder,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: DARK.text,
  },
  statLabel: {
    fontSize: 12,
    color: DARK.secondaryText,
    fontWeight: '600',
    marginTop: 4,
  },
  reliabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  // Cricket tags
  tagsSection: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: DARK.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  tagLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  tagValue: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.text,
  },

  // Complete profile
  completeProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DARK.green + '15',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 16,
    marginTop: 16,
  },
  completeProfileText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.green,
  },

  // Menu
  menuSection: {
    paddingHorizontal: 16,
    marginTop: 20,
    gap: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    gap: 12,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: DARK.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  menuSubtitle: {
    fontSize: 12,
    color: DARK.secondaryText,
    marginTop: 1,
  },

  // Sign out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: DARK.red + '10',
    gap: 8,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.red,
  },
});
