import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { UserPlus, UserCheck, UserX, Award, Gamepad2, Trophy, Star, Zap, Flame, Crown } from 'lucide-react-native';
import { useFriends } from '@/providers/FriendsProvider';
import { useUser } from '@/providers/UserProvider';
import { supabase } from '@/lib/supabase-client';
import { UserProfile } from '@/types';
import Colors from '@/constants/colors';
import { BADGE_LABELS, BADGE_COLORS, getBadgeForPoints, type BadgeLevel } from '@/constants/karma';
import { safeHaptics, Haptics } from '@/lib/haptics';

const BADGE_ICONS: Record<string, any> = {
  rookie: Star,
  player: Zap,
  champion: Flame,
  legend: Trophy,
  mvp: Crown,
};

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { isFriend, getFriendshipWith, sendRequest, removeFriend } = useFriends();

  const [profile, setProfile] = useState<any>(null);
  const [karmaSummary, setKarmaSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [id]);

  const loadProfile = async () => {
    if (!id) return;
    setLoading(true);

    try {
      const [{ data: userData }, { data: karmaData }] = await Promise.all([
        supabase
          .from('users')
          .select('id, name, email, stats, total_karma, bio, role, created_at')
          .eq('id', id)
          .single(),
        supabase
          .from('karma_summary')
          .select('*')
          .eq('user_id', id)
          .maybeSingle(),
      ]);

      setProfile(userData);
      setKarmaSummary(karmaData);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async () => {
    if (!id) return;
    try {
      await sendRequest.mutateAsync(id);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sent!', 'Friend request sent.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send request');
    }
  };

  const handleRemoveFriend = async () => {
    const friendship = getFriendshipWith(id!);
    if (!friendship) return;

    Alert.alert(
      'Remove Friend',
      `Remove ${profile?.name} from your friends?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFriend.mutateAsync(friendship.friendshipId);
              safeHaptics.impact();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to remove friend');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>Player not found</Text>
      </View>
    );
  }

  const isMe = user?.id === id;
  const isFriendWithUser = isFriend(id!);
  const totalKarma = profile.total_karma || karmaSummary?.total_points || 0;
  const badge = getBadgeForPoints(totalKarma);
  const BadgeIcon = BADGE_ICONS[badge] || Star;
  const badgeColor = BADGE_COLORS[badge] || '#8E8E93';

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={styles.scrollContent}>
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarLargeText}>
            {(profile.name || '?').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.profileName}>{profile.name || 'Unknown'}</Text>
        <Text style={styles.profileEmail}>{profile.email}</Text>

        {profile.bio && (
          <Text style={styles.bio}>{profile.bio}</Text>
        )}

        {/* Badge */}
        <View style={styles.badgeRow}>
          <View style={[styles.badgePill, { backgroundColor: badgeColor + '20' }]}>
            <BadgeIcon color={badgeColor} size={16} />
            <Text style={[styles.badgeLabel, { color: badgeColor }]}>
              {BADGE_LABELS[badge]} - {totalKarma} pts
            </Text>
          </View>
        </View>

        {/* Friend Action */}
        {!isMe && (
          <View style={styles.actionRow}>
            {isFriendWithUser ? (
              <Pressable style={styles.friendButton} onPress={handleRemoveFriend}>
                <UserCheck color={Colors.light.primary} size={18} />
                <Text style={styles.friendButtonText}>Friends</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.addFriendButton} onPress={handleAddFriend}>
                <UserPlus color="#fff" size={18} />
                <Text style={styles.addFriendText}>Add Friend</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Gamepad2 color={Colors.light.primary} size={20} />
          <Text style={styles.statValue}>{karmaSummary?.games_played || profile.stats?.games || 0}</Text>
          <Text style={styles.statLabel}>Games</Text>
        </View>
        <View style={styles.statCard}>
          <Trophy color={Colors.light.primary} size={20} />
          <Text style={styles.statValue}>{karmaSummary?.games_hosted || 0}</Text>
          <Text style={styles.statLabel}>Hosted</Text>
        </View>
        <View style={styles.statCard}>
          <Award color={Colors.light.primary} size={20} />
          <Text style={styles.statValue}>{karmaSummary?.bookings_made || 0}</Text>
          <Text style={styles.statLabel}>Bookings</Text>
        </View>
      </View>

      {/* Member Since */}
      <View style={styles.infoSection}>
        <Text style={styles.infoLabel}>Member since</Text>
        <Text style={styles.infoValue}>
          {profile.created_at
            ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
            : 'Unknown'}
        </Text>
      </View>

      {profile.stats?.level && (
        <View style={styles.infoSection}>
          <Text style={styles.infoLabel}>Skill Level</Text>
          <Text style={styles.infoValue}>{profile.stats.level}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  errorText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
  },
  profileCard: {
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarLargeText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.text,
  },
  profileEmail: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 4,
  },
  bio: {
    fontSize: 14,
    color: Colors.light.text,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },
  badgeRow: {
    marginTop: 14,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  badgeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionRow: {
    marginTop: 16,
    width: '100%',
  },
  addFriendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  addFriendText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  friendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary + '15',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  friendButtonText: {
    color: Colors.light.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginTop: 2,
    fontWeight: '500',
  },
  infoSection: {
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: '600',
  },
});
