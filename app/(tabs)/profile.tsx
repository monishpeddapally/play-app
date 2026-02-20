import { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  User,
  HelpCircle,
  Star,
  ChevronRight,
  Trophy,
  Target,
  Award,
  CalendarCheck,
  Building2,
  Settings,
  Users,
  Flame,
  Zap,
  Crown,
} from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';

import Colors from '@/constants/colors';
import { useUser } from '@/providers/UserProvider';
import { useGames } from '@/providers/GamesProvider';
import { useFriends } from '@/providers/FriendsProvider';
import { useKarma } from '@/providers/KarmaProvider';
import { useStreak } from '@/providers/StreakProvider';
import { trpc } from '@/lib/trpc';
import { validateEmail, EmailValidationResult } from '@/utils/emailValidation';
import { router, Href } from 'expo-router';
import { BADGE_LABELS, BADGE_COLORS, type BadgeLevel } from '@/constants/karma';
import { getLeagueForXP } from '@/constants/gamification';
import ProgressRing from '@/components/ProgressRing';

const BADGE_ICONS: Record<string, any> = {
  rookie: Star,
  player: Zap,
  champion: Flame,
  legend: Trophy,
  mvp: Crown,
};

function checkIsSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

export default function ProfileScreen() {
  const { user, isGuest, signOut, updateProfile } = useUser();
  const { myCreatedGames, myJoinedGames } = useGames();
  const { friendCount, pendingCount } = useFriends();
  const { totalPoints, currentBadge } = useKarma();

  const { streak, completedChallengesCount, totalChallenges, unlockedCount, totalAchievements } = useStreak();
  const league = getLeagueForXP(totalPoints);

  const BadgeIcon = BADGE_ICONS[currentBadge] || Star;
  const badgeColor = BADGE_COLORS[currentBadge as BadgeLevel] || '#8E8E93';
  
  const userRole = user?.role;
  const isSuperAdmin = !isGuest && !!user && checkIsSuperAdmin(userRole);
  
  console.log('[Profile] Initial check - User:', user?.email, 'Role:', userRole, 'isGuest:', isGuest, 'isSuperAdmin:', isSuperAdmin);
  
  const myVenuesQuery = trpc.venues.getMyVenues.useQuery(undefined, {
    enabled: !isGuest && !!user && !isSuperAdmin,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });
  
  // Super admins ALWAYS see Manage Venues, regardless of query state or errors
  // Regular users see it only if they own venues (query must succeed and return venues)
  const hasVenues = !myVenuesQuery.isLoading && !myVenuesQuery.error && myVenuesQuery.data && myVenuesQuery.data.length > 0;
  const isVenueOwner = !isGuest && !!user && (isSuperAdmin || hasVenues);
  
  console.log('[Profile] User:', user?.email, 'Role:', userRole, 'isGuest:', isGuest);
  console.log('[Profile] isSuperAdmin:', isSuperAdmin, 'isVenueOwner:', isVenueOwner);
  console.log('[Profile] myVenuesQuery - enabled:', !isGuest && !!user && !isSuperAdmin, 'loading:', myVenuesQuery.isLoading, 'error:', myVenuesQuery.error?.message, 'venuesCount:', myVenuesQuery.data?.length);
  
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [emailValidation, setEmailValidation] = useState<EmailValidationResult | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  

  const handleSave = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const validation = validateEmail(email.trim());
    if (!validation.isValid) {
      Alert.alert('Invalid Email', validation.error || 'Please enter a valid email address');
      return;
    }

    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setEmailValidation(null);
    setEmailTouched(false);
    setIsEditing(false);
  };

  const menuItems = [
    {
      icon: Users,
      label: 'Friends',
      subtitle: `${friendCount} friends${pendingCount > 0 ? ` · ${pendingCount} pending` : ''}`,
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/friends' as Href);
      },
      authRequired: true,
    },
    {
      icon: Award,
      label: 'Karma & Rewards',
      subtitle: `${totalPoints} points · ${BADGE_LABELS[currentBadge as BadgeLevel]}`,
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/karma' as Href);
      },
      authRequired: true,
    },
    {
      icon: CalendarCheck,
      label: 'My Bookings',
      subtitle: 'View all bookings',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/(tabs)/bookings' as Href);
      },
    },
    // Venue Owner: Manage their own venue slots
    ...(user?.role === 'venue_owner' ? [{
      icon: Building2,
      label: 'Manage Slots',
      subtitle: 'Control your venue availability',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/manage-slots' as Href);
      },
      authRequired: true,
    }] : []),
    // Super Admin: Manage all venues
    ...(user?.role === 'super_admin' ? [{
      icon: Building2,
      label: 'Manage All Venues',
      subtitle: 'Admin access to all venues',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/admin-venues' as Href);
      },
      authRequired: true,
    }] : []),
    {
      icon: Star,
      label: 'Rate Us',
      subtitle: 'Share your feedback',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert(
          'Rate Our App',
          'Enjoying the app? Please rate us on the App Store!',
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Rate Now', onPress: () => Alert.alert('Thank you!', 'Your feedback means a lot to us!') },
          ]
        );
      },
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      subtitle: 'Contact: support@playapp.com',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert('Help & Support', 'Need help? Contact us at:\n\nsupport@playapp.com\n\nWe typically respond within 24 hours.');
      },
    },
    {
      icon: Settings,
      label: 'Settings',
      subtitle: 'Manage account preferences',
      action: () => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push('/settings' as Href);
      },
      authRequired: true,
    },
  ];

  const totalGames = (myCreatedGames?.length || 0) + (myJoinedGames?.length || 0);

  const stats = [
    { icon: Flame, label: 'Streak', value: streak.currentStreak.toString(), color: '#FF6B35' },
    { icon: Trophy, label: 'Games', value: totalGames > 0 ? totalGames.toString() : (user?.stats.games.toString() || '0'), color: Colors.light.primary },
    { icon: Star, label: 'Achievements', value: `${unlockedCount}/${totalAchievements}`, color: '#FFD700' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <User color="#FFFFFF" size={40} />
            </View>
            {!isEditing && (
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  setIsEditing(true);
                }}
              >
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {isEditing ? (
            <View style={styles.editForm}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={Colors.light.secondaryText}
                />
              </View>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={[
                    styles.input,
                    emailTouched && emailValidation && !emailValidation.isValid && styles.inputError,
                    emailTouched && emailValidation?.isValid && styles.inputSuccess,
                  ]}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (text.trim()) {
                      setEmailValidation(validateEmail(text.trim()));
                    } else {
                      setEmailValidation(null);
                    }
                  }}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="Enter your email"
                  placeholderTextColor={Colors.light.secondaryText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {emailTouched && emailValidation && !emailValidation.isValid && (
                  <Text style={styles.errorText}>{emailValidation.error}</Text>
                )}
                {emailValidation?.suggestion && (
                  <TouchableOpacity
                    onPress={() => {
                      setEmail(emailValidation.suggestion!);
                      setEmailValidation(validateEmail(emailValidation.suggestion!));
                    }}
                  >
                    <Text style={styles.suggestionText}>Tap to use: {emailValidation.suggestion}</Text>
                  </TouchableOpacity>
                )}
                {emailTouched && emailValidation?.isValid && (
                  <Text style={styles.successText}>Email looks good!</Text>
                )}
              </View>
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancel}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.name}>{isGuest ? 'Guest User' : user?.name}</Text>
              <Text style={styles.email}>{isGuest ? 'Sign in to save your data' : user?.email}</Text>

              {/* Gamification Stats */}
              {!isGuest && (
                <Pressable
                  style={styles.gamRow}
                  onPress={() => {
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    router.push('/karma' as Href);
                  }}
                >
                  <View style={styles.gamChip}>
                    <Flame color="#FF6B35" size={14} fill={streak.currentStreak > 0 ? '#FF6B35' : 'none'} />
                    <Text style={styles.gamChipTextOrange}>{streak.currentStreak}</Text>
                  </View>
                  <View style={styles.gamChip}>
                    <Zap color="#FFD700" size={14} fill="#FFD700" />
                    <Text style={styles.gamChipTextGold}>{totalPoints} XP</Text>
                  </View>
                  <View style={[styles.gamChip, { backgroundColor: league.color + '15' }]}>
                    <Trophy color={league.color} size={14} />
                    <Text style={[styles.gamChipTextGold, { color: league.color }]}>{league.name}</Text>
                  </View>
                </Pressable>
              )}

              {isGuest && (
                <TouchableOpacity
                  style={styles.signInButton}
                  onPress={() => {
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    router.push('/auth' as Href);
                  }}
                >
                  <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <View style={styles.statsContainer}>
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <View key={index} style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: (stat.color || Colors.light.primary) + '12' }]}>
                  <IconComponent color={stat.color || Colors.light.primary} size={24} />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            );
          })}
        </View>



        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {menuItems.map((item, index) => {
            const IconComponent = item.icon;
            if ((item as any).authRequired && isGuest) return null;
            if ((item as any).venueOwnerOnly && !isVenueOwner) return null;
            return (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={item.action}
              >
                <View style={styles.menuIconContainer}>
                  <IconComponent color={Colors.light.text} size={22} />
                </View>
                <View style={styles.menuTextContainer}>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
                <ChevronRight color={Colors.light.secondaryText} size={20} />
              </TouchableOpacity>
            );
          })}
        </View>

        {!isGuest && (
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                      await signOut();
                      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
                      Alert.alert('Signed Out', 'You have been signed out successfully.');
                    },
                  },
                ]
              );
            }}
          >
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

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
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  editButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.text,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  email: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  gamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  gamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.04)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  gamChipTextOrange: {
    fontSize: 13,
    fontWeight: '800' as const,
    color: '#FF6B35',
  },
  gamChipTextGold: {
    fontSize: 13,
    fontWeight: '800' as const,
    color: '#FFD700',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },

  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  signInButton: {
    marginTop: 16,
    backgroundColor: Colors.light.primary,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  signInText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutButton: {
    marginHorizontal: 20,
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF3B30',
  },
  bottomSpacing: {
    height: 120,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  paymentMethodsModal: {
    backgroundColor: Colors.light.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
  },
  closeModalButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalText: {
    fontSize: 32,
    fontWeight: '300',
    color: Colors.light.secondaryText,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  emptyPaymentMethods: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 8,
  },
  paymentMethodCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  paymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardDetails: {
    marginLeft: 12,
    flex: 1,
  },
  cardBrand: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  cardExpiry: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  deleteButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.background,
  },
  deleteButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF3B30',
  },
  addCardButton: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.light.border,
    borderStyle: 'dashed',
  },
  addCardButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  editForm: {
    width: '100%',
    gap: 16,
  },
  inputContainer: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  input: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: Colors.light.text,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  inputSuccess: {
    borderColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  errorText: {
    fontSize: 13,
    color: '#FF3B30',
    marginTop: 6,
    fontWeight: '500',
  },
  successText: {
    fontSize: 13,
    color: '#34C759',
    marginTop: 6,
    fontWeight: '500',
  },
  suggestionText: {
    fontSize: 13,
    color: Colors.light.primary,
    marginTop: 6,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.light.background,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  saveButton: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
