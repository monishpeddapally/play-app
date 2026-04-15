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
  User,
  HelpCircle,
  ChevronRight,
  Shield,
  Users,
  Settings,
  Edit3,
  X,
  Check,
} from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { router, Href } from 'expo-router';

import { useUser } from '@/providers/UserProvider';
import { useGames } from '@/providers/GamesProvider';
import { useFriends } from '@/providers/FriendsProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { validateEmail } from '@/utils/emailValidation';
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

const ROLE_LABELS: Record<string, string> = {
  batsman: 'Batsman',
  batter: 'Batter',
  bowler: 'Bowler',
  all_rounder: 'All-Rounder',
  allrounder: 'All-Rounder',
  wicketkeeper: 'Wicketkeeper',
  keeper: 'Wicketkeeper',
};

export default function ProfileScreen() {
  const { user, isGuest, signOut, updateProfile } = useUser();
  const { myCreatedGames, myJoinedGames } = useGames();
  const { friendCount, pendingCount } = useFriends();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  const totalGames = (myCreatedGames?.length || 0) + (myJoinedGames?.length || 0);
  const gamesPlayed = (user as any)?.games_played || totalGames;
  const reliabilityScore = (user as any)?.reliability_score ?? 100;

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

  const menuItems = [
    {
      icon: Users,
      label: 'Friends',
      subtitle: `${friendCount} friends${pendingCount > 0 ? ` · ${pendingCount} pending` : ''}`,
      action: () => router.push('/friends' as Href),
      authRequired: true,
    },
    {
      icon: Settings,
      label: 'Settings',
      subtitle: 'Account preferences',
      action: () => router.push('/settings' as Href),
      authRequired: true,
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      subtitle: 'support@playapp.com',
      action: () => showAlert('Help & Support', 'Need help? Contact us at:\n\nsupport@playapp.com\n\nWe typically respond within 24 hours.'),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarRow}>
            <TouchableOpacity onPress={() => setShowAvatarPicker(true)} activeOpacity={0.7}>
              <CricketAvatar avatarId={user?.avatar_id} fallbackName={user?.name} size={64} />
              <View style={styles.editAvatarBadge}>
                <Edit3 color={DARK.text} size={10} />
              </View>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              {isEditing ? (
                <View style={styles.editForm}>
                  <TextInput
                    style={styles.editInput}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={DARK.secondaryText}
                  />
                  <TextInput
                    style={styles.editInput}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email"
                    placeholderTextColor={DARK.secondaryText}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <View style={styles.editActions}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                      <X color={DARK.secondaryText} size={18} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                      <Check color="#000" size={18} />
                      <Text style={styles.saveBtnText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.name}>{isGuest ? 'Guest' : user?.name || 'Player'}</Text>
                  <Text style={styles.email}>{isGuest ? 'Sign in to save your data' : user?.email}</Text>
                  {!isGuest && (user as any)?.primary_role && (
                    <Text style={styles.role}>{ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role}</Text>
                  )}
                </>
              )}
            </View>
            {!isEditing && !isGuest && (
              <TouchableOpacity style={styles.editIconBtn} onPress={() => setIsEditing(true)}>
                <Edit3 color={DARK.secondaryText} size={18} />
              </TouchableOpacity>
            )}
          </View>

          {isGuest && (
            <TouchableOpacity
              style={styles.signInButton}
              onPress={() => router.push('/auth' as Href)}
            >
              <Text style={styles.signInText}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Cricket Stats */}
        {!isGuest && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{gamesPlayed}</Text>
              <Text style={styles.statLabel}>Matches</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{myCreatedGames?.length || 0}</Text>
              <Text style={styles.statLabel}>Hosted</Text>
            </View>
            <View style={styles.statCard}>
              <View style={styles.reliabilityRow}>
                <Shield color={reliabilityScore >= 80 ? DARK.green : reliabilityScore >= 50 ? DARK.orange : DARK.red} size={14} />
                <Text style={[styles.statValue, { color: reliabilityScore >= 80 ? DARK.green : reliabilityScore >= 50 ? DARK.orange : DARK.red }]}>
                  {reliabilityScore}%
                </Text>
              </View>
              <Text style={styles.statLabel}>Reliability</Text>
            </View>
          </View>
        )}

        {/* Cricket Profile Details */}
        {!isGuest && (
          <View style={styles.cricketCard}>
            <Text style={styles.sectionLabel}>CRICKET PROFILE</Text>
            <View style={styles.cricketGrid}>
              {(user as any)?.batting_position && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Batting</Text>
                  <Text style={styles.cricketItemValue}>{(user as any).batting_position}</Text>
                </View>
              )}
              {(user as any)?.bowling_type && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Bowling</Text>
                  <Text style={styles.cricketItemValue}>{(user as any).bowling_type}</Text>
                </View>
              )}
              {(user as any)?.fielding_position && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Fielding</Text>
                  <Text style={styles.cricketItemValue}>{(user as any).fielding_position}</Text>
                </View>
              )}
              {(user as any)?.primary_role && (
                <View style={styles.cricketItem}>
                  <Text style={styles.cricketItemLabel}>Role</Text>
                  <Text style={styles.cricketItemValue}>
                    {ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role}
                  </Text>
                </View>
              )}
            </View>
            {!(user as any)?.onboarding_completed && (
              <TouchableOpacity
                style={styles.completeProfileBtn}
                onPress={() => router.push('/onboarding' as Href)}
              >
                <Text style={styles.completeProfileText}>Complete Cricket Profile</Text>
                <ChevronRight color={DARK.green} size={18} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Menu */}
        <View style={styles.menuSection}>
          {menuItems.map((item, index) => {
            if (item.authRequired && isGuest) return null;
            const IconComp = item.icon;
            return (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  item.action();
                }}
              >
                <View style={styles.menuIcon}>
                  <IconComp color={DARK.text} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
                <ChevronRight color={DARK.secondaryText} size={18} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Sign Out */}
        {!isGuest && (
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
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  profileCard: {
    backgroundColor: DARK.card,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: DARK.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: DARK.card,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: DARK.text,
  },
  email: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  role: {
    fontSize: 13,
    color: DARK.green,
    fontWeight: '600',
    marginTop: 4,
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editForm: {
    gap: 10,
  },
  editInput: {
    backgroundColor: DARK.bg,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: DARK.text,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  editActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 36,
    gap: 6,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  signInButton: {
    backgroundColor: DARK.green,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  signInText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginTop: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: DARK.text,
  },
  statLabel: {
    fontSize: 12,
    color: DARK.secondaryText,
    marginTop: 4,
    fontWeight: '600',
  },
  reliabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  // Cricket Profile
  cricketCard: {
    backgroundColor: DARK.card,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.secondaryText,
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  cricketGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cricketItem: {
    backgroundColor: DARK.bg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: '45%',
    flex: 1,
  },
  cricketItemLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cricketItemValue: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.text,
  },
  completeProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DARK.green + '15',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 12,
  },
  completeProfileText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.green,
  },
  // Menu
  menuSection: {
    paddingHorizontal: 16,
    marginTop: 16,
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
  signOutBtn: {
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: DARK.red + '15',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DARK.red + '30',
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK.red,
  },
});
