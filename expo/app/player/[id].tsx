import { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Shield, UserPlus, UserCheck } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useUser } from '@/providers/UserProvider';
import { useFriends } from '@/providers/FriendsProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';
import { ROLE_LABELS, BATTING_LABELS, BOWLING_LABELS, FIELDING_LABELS, displayLabel } from '@/lib/format-labels';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useUser();
  const { isFriend, sendRequest, getFriendshipWith } = useFriends();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const { data } = await supabase
          .from('users')
          .select('id, name, email, primary_role, batting_position, bowling_type, fielding_position, reliability_score, games_played, created_at')
          .eq('id', id)
          .maybeSingle();
        setProfile(data);
      } catch (e) {
        console.warn('Failed to fetch player:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleAddFriend = async () => {
    if (!id) return;
    try {
      await sendRequest.mutateAsync(id);
      showAlert('Sent', 'Friend request sent.');
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to send request');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.tint} />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <ChevronLeft color={Colors.tint} size={22} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Player not found</Text>
          <TouchableOpacity style={styles.goBackBtn} onPress={() => router.back()}>
            <Text style={styles.goBackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isMe = user?.id === profile.id;
  const alreadyFriend = isFriend(profile.id);
  const reliabilityScore = profile.reliability_score ?? 100;
  const reliabilityColor = reliabilityScore >= 80 ? Colors.tint : reliabilityScore >= 50 ? Colors.orange : Colors.red;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header — iOS 26 back chevron */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ChevronLeft color={Colors.tint} size={22} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile hero */}
        <View style={styles.heroSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(profile.name || '?').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{profile.name || 'Player'}</Text>
          {profile.primary_role && (
            <Text style={styles.roleTag}>{ROLE_LABELS[profile.primary_role] || profile.primary_role}</Text>
          )}

          {/* Friend action */}
          {!isMe && !alreadyFriend && (
            <TouchableOpacity style={styles.addFriendBtn} onPress={handleAddFriend}>
              <UserPlus color="#000" size={16} />
              <Text style={styles.addFriendText}>Add Friend</Text>
            </TouchableOpacity>
          )}
          {!isMe && alreadyFriend && (
            <View style={styles.friendBadge}>
              <UserCheck color={Colors.tint} size={15} />
              <Text style={styles.friendBadgeText}>Friends</Text>
            </View>
          )}
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{profile.games_played || 0}</Text>
            <Text style={styles.statLabel}>Matches</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.reliabilityInline}>
              <Shield color={reliabilityColor} size={14} />
              <Text style={[styles.statValue, { color: reliabilityColor }]}>{reliabilityScore}%</Text>
            </View>
            <Text style={styles.statLabel}>Reliability</Text>
          </View>
        </View>

        {/* Cricket Profile — grouped card */}
        <Text style={styles.sectionLabel}>CRICKET PROFILE</Text>
        <View style={styles.glassCard}>
          {profile.primary_role && (
            <View style={styles.profileRow}>
              <Text style={styles.profileRowLabel}>Role</Text>
              <Text style={styles.profileRowValue}>{ROLE_LABELS[profile.primary_role] || profile.primary_role}</Text>
            </View>
          )}
          {profile.batting_position && (
            <>
              <View style={styles.profileSeparator} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>Batting</Text>
                <Text style={styles.profileRowValue}>{displayLabel(profile.batting_position, BATTING_LABELS)}</Text>
              </View>
            </>
          )}
          {profile.bowling_type && (
            <>
              <View style={styles.profileSeparator} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>Bowling</Text>
                <Text style={styles.profileRowValue}>{displayLabel(profile.bowling_type, BOWLING_LABELS)}</Text>
              </View>
            </>
          )}
          {profile.fielding_position && (
            <>
              <View style={styles.profileSeparator} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>Fielding</Text>
                <Text style={styles.profileRowValue}>{displayLabel(profile.fielding_position, FIELDING_LABELS)}</Text>
              </View>
            </>
          )}
          {!profile.batting_position && !profile.bowling_type && !profile.primary_role && (
            <Text style={styles.emptyText}>No cricket profile set up yet</Text>
          )}
        </View>

        <View style={{ height: 100 }} />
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  // Header
  header: {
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

  // Hero
  heroSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.tint,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000',
  },
  name: {
    ...Typography.title2,
    color: Colors.label,
  },
  roleTag: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.tint,
    marginTop: 4,
  },
  addFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.tint,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Layout.pillRadius,
    gap: 6,
    marginTop: 16,
  },
  addFriendText: {
    ...Typography.subheadline,
    fontWeight: '700',
    color: '#000',
  },
  friendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    backgroundColor: Colors.tintMuted,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Layout.pillRadius,
  },
  friendBadgeText: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.tint,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    padding: 14,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.label,
  },
  statLabel: {
    ...Typography.caption1,
    color: Colors.secondaryLabel,
    marginTop: 4,
  },
  reliabilityInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  // Section label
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

  // Profile rows — iOS Settings style
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Layout.screenPadding,
    minHeight: 44,
  },
  profileSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },
  profileRowLabel: {
    ...Typography.body,
    color: Colors.label,
  },
  profileRowValue: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },

  emptyText: {
    ...Typography.body,
    color: Colors.secondaryLabel,
    textAlign: 'center',
    paddingVertical: 16,
  },
  goBackBtn: {
    backgroundColor: Colors.tint,
    borderRadius: Layout.buttonRadius,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  goBackText: {
    ...Typography.subheadline,
    fontWeight: '700',
    color: '#000',
  },
});
