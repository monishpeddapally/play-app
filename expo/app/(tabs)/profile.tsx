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
import { ROLE_LABELS, BATTING_LABELS, BOWLING_LABELS, FIELDING_LABELS, displayLabel } from '@/lib/format-labels';
import CricketAvatar from '@/components/CricketAvatar';
import AvatarPicker from '@/components/AvatarPicker';
import { AvatarId } from '@/types';
import { Colors, Typography, Spacing, Layout, CommonStyles } from '@/lib/design-system';

export default function ProfileScreen() {
  const { user, isGuest, signOut, updateProfile } = useUser();
  const { myCreatedGames, myJoinedGames } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [name, setName] = useState(user?.name || '');

  const formatPhone = (phone?: string) => {
    if (!phone) return null;
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('1') && digits.length === 11) digits = digits.slice(1);
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return phone;
  };

  const totalGames = (myCreatedGames?.length || 0) + (myJoinedGames?.length || 0);
  const gamesPlayed = (user as any)?.games_played || totalGames;
  const reliabilityScore = (user as any)?.reliability_score ?? 100;
  const reliabilityColor = reliabilityScore >= 80 ? Colors.tint : reliabilityScore >= 50 ? Colors.orange : Colors.red;

  const handleSave = async () => {
    if (!name.trim()) {
      showAlert('Error', 'Please enter your name');
      return;
    }
    try {
      await updateProfile({ name: name.trim() });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
    } catch {
      showAlert('Error', 'Failed to update profile');
    }
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setIsEditing(false);
  };

  const cricketTags: { label: string; value: string }[] = [];
  if ((user as any)?.primary_role) cricketTags.push({ label: 'Role', value: ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role });
  if ((user as any)?.batting_position) cricketTags.push({ label: 'Batting', value: displayLabel((user as any).batting_position, BATTING_LABELS) });
  if ((user as any)?.bowling_type) cricketTags.push({ label: 'Bowling', value: displayLabel((user as any).bowling_type, BOWLING_LABELS) });
  if ((user as any)?.fielding_position) cricketTags.push({ label: 'Fielding', value: displayLabel((user as any).fielding_position, FIELDING_LABELS) });

  if (isGuest) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.guestContainer}>
          <CricketAvatar size={72} />
          <Text style={styles.guestTitle}>Welcome to Play</Text>
          <Text style={styles.guestSubtitle}>Sign in to track your matches, build your cricket profile, and connect with players.</Text>
          <TouchableOpacity style={[CommonStyles.primaryButton, { paddingHorizontal: 40, height: 44 }]} onPress={() => router.push('/auth' as Href)}>
            <Text style={CommonStyles.primaryButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Large Title + Settings */}
        <View style={styles.headerRow}>
          <Text style={styles.largeTitle}>Profile</Text>
          <TouchableOpacity onPress={() => router.push('/settings' as Href)}>
            <Settings color={Colors.secondaryLabel} size={22} />
          </TouchableOpacity>
        </View>

        {/* Avatar + Name — centered */}
        <View style={styles.heroSection}>
          <TouchableOpacity onPress={() => setShowAvatarPicker(true)} activeOpacity={0.7}>
            <CricketAvatar avatarId={user?.avatar_id} fallbackName={user?.name} size={80} />
            <View style={styles.editAvatarBadge}>
              <Edit3 color={Colors.label} size={10} />
            </View>
          </TouchableOpacity>

          {isEditing ? (
            <View style={styles.editForm}>
              <TextInput
                style={styles.editInput}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={Colors.secondaryLabel}
                textAlign="center"
                autoFocus
              />
              {user?.phone && <Text style={styles.heroPhone}>{formatPhone(user.phone)}</Text>}
              <View style={styles.editActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                  <X color={Colors.secondaryLabel} size={16} />
                  <Text style={{ ...Typography.footnote, fontWeight: '500', color: Colors.secondaryLabel }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Check color="#000" size={16} />
                  <Text style={{ ...Typography.footnote, fontWeight: '600', color: '#000' }}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setIsEditing(true)} activeOpacity={0.7}>
              <Text style={styles.heroName}>{user?.name || 'Player'}</Text>
              {user?.phone && <Text style={styles.heroPhone}>{formatPhone(user.phone)}</Text>}
              {(user as any)?.primary_role && (
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>
                    {ROLE_LABELS[(user as any).primary_role] || (user as any).primary_role}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Stats — horizontal metrics row (Apple Fitness style) */}
        <View style={styles.statsContainer}>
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Shield color={reliabilityColor} size={14} />
              <Text style={[styles.statValue, { color: reliabilityColor }]}>{reliabilityScore}%</Text>
            </View>
            <Text style={styles.statLabel}>Reliability</Text>
          </View>
        </View>

        {/* Cricket Profile — grouped section */}
        {cricketTags.length > 0 && (
          <>
            <Text style={CommonStyles.sectionHeader}>Cricket Profile</Text>
            <View style={styles.groupedSection}>
              {cricketTags.map((tag, i) => (
                <View key={i}>
                  {i > 0 && <View style={styles.rowSeparator} />}
                  <View style={styles.groupedRow}>
                    <Text style={{ ...Typography.body, color: Colors.label, flex: 1 }}>{tag.label}</Text>
                    <Text style={{ ...Typography.body, color: Colors.secondaryLabel }}>{tag.value}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Complete profile CTA */}
        {!(user as any)?.onboarding_completed && (
          <TouchableOpacity
            style={styles.completeProfileBtn}
            onPress={() => router.push('/onboarding' as Href)}
          >
            <Text style={{ ...Typography.subheadline, fontWeight: '500', color: Colors.tint }}>Complete Cricket Profile</Text>
            <ChevronRight color={Colors.tint} size={18} />
          </TouchableOpacity>
        )}

        {/* Menu — grouped section */}
        <Text style={CommonStyles.sectionHeader}> </Text>
        <View style={styles.groupedSection}>
          <TouchableOpacity
            style={styles.groupedRow}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              showAlert('Help & Support', 'Need help? Contact us at:\n\nsupport@playapp.com\n\nWe typically respond within 24 hours.');
            }}
          >
            <HelpCircle color={Colors.secondaryLabel} size={20} />
            <Text style={{ ...Typography.body, color: Colors.label, flex: 1, marginLeft: 4 }}>Help & Support</Text>
            <ChevronRight color={Colors.tertiaryLabel} size={16} />
          </TouchableOpacity>

          <View style={styles.rowSeparator} />

          <TouchableOpacity
            style={styles.groupedRow}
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
            <LogOut color={Colors.red} size={20} />
            <Text style={{ ...Typography.body, color: Colors.red, marginLeft: 4 }}>Sign Out</Text>
          </TouchableOpacity>
        </View>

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
  screen: { flex: 1, backgroundColor: Colors.bg },

  // Guest
  guestContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 40, paddingBottom: 80,
  },
  guestTitle: { ...Typography.title2, color: Colors.label, marginTop: 20 },
  guestSubtitle: {
    ...Typography.subheadline, color: Colors.secondaryLabel,
    textAlign: 'center', lineHeight: 22, marginTop: 8, marginBottom: 28,
  },

  // Header
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Layout.screenPadding, paddingTop: Spacing.lg, paddingBottom: Spacing.xs,
  },
  largeTitle: { ...Typography.largeTitle, color: Colors.label },

  // Hero
  heroSection: { alignItems: 'center', paddingTop: Spacing.lg, paddingBottom: Spacing.xxl },
  editAvatarBadge: {
    position: 'absolute', bottom: 2, right: 2,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.elevatedBg, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: Colors.bg,
  },
  heroName: { ...Typography.title2, color: Colors.label, textAlign: 'center', marginTop: 12 },
  heroPhone: { ...Typography.subheadline, color: Colors.secondaryLabel, textAlign: 'center', marginTop: 4 },
  rolePill: {
    alignSelf: 'center', backgroundColor: Colors.tintMuted,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.tintGlass,
  },
  rolePillText: { ...Typography.footnote, fontWeight: '500', color: Colors.tint },

  // Edit form
  editForm: { width: '100%', paddingHorizontal: 32, marginTop: 16, gap: 10 },
  editInput: {
    backgroundColor: Colors.cardBg, borderRadius: Layout.cardRadius,
    padding: 12, ...Typography.body, color: Colors.label, letterSpacing: 0,
  },
  editActions: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginTop: 4 },
  cancelBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: Colors.cardBg,
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.tint, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8,
  },

  // Stats — Apple Fitness-style metrics row
  statsContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.cardBg, borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding, paddingVertical: Spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: StyleSheet.hairlineWidth, height: 28, backgroundColor: Colors.separator },
  statValue: { ...Typography.title2, color: Colors.label },
  statLabel: { ...Typography.caption1, color: Colors.secondaryLabel, marginTop: 2 },

  // Grouped sections
  groupedSection: {
    backgroundColor: Colors.cardBg, borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding, overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  groupedRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 11, paddingHorizontal: Layout.screenPadding,
    minHeight: 44, gap: 10,
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },

  // Complete profile
  completeProfileBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.tintMuted, borderRadius: Layout.cardRadius,
    paddingHorizontal: Layout.screenPadding, paddingVertical: 12,
    marginHorizontal: Layout.screenPadding, marginTop: Spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.tintGlass,
  },
});
