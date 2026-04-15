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
import { ArrowLeft, Shield, UserPlus, UserCheck } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useUser } from '@/providers/UserProvider';
import { useFriends } from '@/providers/FriendsProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';
import { ROLE_LABELS, BATTING_LABELS, BOWLING_LABELS, FIELDING_LABELS, displayLabel } from '@/lib/format-labels';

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
        console.error('Failed to fetch player:', e);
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={DARK.green} />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Player Profile</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 15, color: DARK.secondaryText }}>Player not found</Text>
          <TouchableOpacity
            style={{ backgroundColor: DARK.green, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 16 }}
            onPress={() => router.back()}
          >
            <Text style={{ color: '#000', fontSize: 15, fontWeight: '700' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isMe = user?.id === profile.id;
  const alreadyFriend = isFriend(profile.id);
  const reliabilityScore = profile.reliability_score ?? 100;
  const reliabilityColor = reliabilityScore >= 80 ? DARK.green : reliabilityScore >= 50 ? DARK.orange : DARK.red;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Player Profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar + Name */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(profile.name || '?').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{profile.name || 'Player'}</Text>
          {profile.primary_role && (
            <Text style={styles.role}>{ROLE_LABELS[profile.primary_role] || profile.primary_role}</Text>
          )}

          {/* Add Friend Button */}
          {!isMe && !alreadyFriend && (
            <TouchableOpacity style={styles.addFriendBtn} onPress={handleAddFriend}>
              <UserPlus color="#000" size={18} />
              <Text style={styles.addFriendText}>Add Friend</Text>
            </TouchableOpacity>
          )}
          {!isMe && alreadyFriend && (
            <View style={styles.friendBadge}>
              <UserCheck color={DARK.green} size={16} />
              <Text style={styles.friendBadgeText}>Friends</Text>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{profile.games_played || 0}</Text>
            <Text style={styles.statLabel}>Matches</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.reliabilityRow}>
              <Shield color={reliabilityColor} size={14} />
              <Text style={[styles.statValue, { color: reliabilityColor }]}>{reliabilityScore}%</Text>
            </View>
            <Text style={styles.statLabel}>Reliability</Text>
          </View>
        </View>

        {/* Cricket Profile */}
        <View style={styles.cricketCard}>
          <Text style={styles.sectionLabel}>CRICKET PROFILE</Text>
          <View style={styles.cricketGrid}>
            {profile.batting_position && (
              <View style={styles.cricketItem}>
                <Text style={styles.cricketItemLabel}>Batting</Text>
                <Text style={styles.cricketItemValue}>{displayLabel(profile.batting_position, BATTING_LABELS)}</Text>
              </View>
            )}
            {profile.bowling_type && (
              <View style={styles.cricketItem}>
                <Text style={styles.cricketItemLabel}>Bowling</Text>
                <Text style={styles.cricketItemValue}>{displayLabel(profile.bowling_type, BOWLING_LABELS)}</Text>
              </View>
            )}
            {profile.fielding_position && (
              <View style={styles.cricketItem}>
                <Text style={styles.cricketItemLabel}>Fielding</Text>
                <Text style={styles.cricketItemValue}>{displayLabel(profile.fielding_position, FIELDING_LABELS)}</Text>
              </View>
            )}
            {profile.primary_role && (
              <View style={styles.cricketItem}>
                <Text style={styles.cricketItemLabel}>Role</Text>
                <Text style={styles.cricketItemValue}>{ROLE_LABELS[profile.primary_role] || profile.primary_role}</Text>
              </View>
            )}
          </View>
          {!profile.batting_position && !profile.bowling_type && !profile.primary_role && (
            <Text style={styles.noCricketData}>No cricket profile set up yet</Text>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARK.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: DARK.cardBorder,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: DARK.card,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: DARK.text },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  profileSection: { alignItems: 'center', paddingVertical: 28 },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: DARK.green,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: '#000' },
  name: { fontSize: 22, fontWeight: '700', color: DARK.text },
  role: { fontSize: 14, fontWeight: '600', color: DARK.green, marginTop: 4 },
  addFriendBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: DARK.green,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, gap: 6, marginTop: 16,
  },
  addFriendText: { fontSize: 14, fontWeight: '700', color: '#000' },
  friendBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16,
    backgroundColor: DARK.green + '20', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
  },
  friendBadgeText: { fontSize: 14, fontWeight: '600', color: DARK.green },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: DARK.card, borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: DARK.cardBorder,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: DARK.text },
  statLabel: { fontSize: 12, color: DARK.secondaryText, marginTop: 4, fontWeight: '600' },
  reliabilityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cricketCard: {
    backgroundColor: DARK.card, marginHorizontal: 16, marginTop: 12,
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  sectionLabel: {
    fontSize: 12, fontWeight: '700', color: DARK.secondaryText,
    letterSpacing: 0.8, marginBottom: 12,
  },
  cricketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cricketItem: {
    backgroundColor: DARK.bg, borderRadius: 10, paddingHorizontal: 14,
    paddingVertical: 10, minWidth: '45%', flex: 1,
  },
  cricketItemLabel: {
    fontSize: 11, fontWeight: '600', color: DARK.secondaryText,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4,
  },
  cricketItemValue: { fontSize: 15, fontWeight: '700', color: DARK.text },
  noCricketData: { fontSize: 14, color: DARK.secondaryText, textAlign: 'center', paddingVertical: 12 },
});
