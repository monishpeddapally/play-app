import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Check } from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';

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

const PRIMARY_ROLES = [
  { key: 'batsman', label: 'Batsman', emoji: '🏏' },
  { key: 'bowler', label: 'Bowler', emoji: '🎯' },
  { key: 'all_rounder', label: 'All-Rounder', emoji: '⭐' },
  { key: 'wicketkeeper', label: 'Wicketkeeper', emoji: '🧤' },
];

const BATTING_POSITIONS = [
  { key: 'opener', label: 'Opener' },
  { key: 'top_order', label: 'Top Order (3-4)' },
  { key: 'middle_order', label: 'Middle Order (5-6)' },
  { key: 'lower_order', label: 'Lower Order (7-8)' },
  { key: 'tailender', label: 'Tail-ender' },
  { key: 'flexible', label: 'Flexible' },
];

const BOWLING_TYPES = [
  { key: 'fast', label: 'Fast' },
  { key: 'medium_fast', label: 'Medium Fast' },
  { key: 'medium', label: 'Medium' },
  { key: 'off_spin', label: 'Off Spin' },
  { key: 'leg_spin', label: 'Leg Spin' },
  { key: 'left_arm_spin', label: 'Left Arm Spin' },
  { key: 'none', label: "I don't bowl" },
];

const FIELDING_POSITIONS = [
  { key: 'slip', label: 'Slips' },
  { key: 'close_in', label: 'Close-in' },
  { key: 'inner_ring', label: 'Inner Ring' },
  { key: 'boundary', label: 'Boundary' },
  { key: 'wicketkeeper', label: 'Wicketkeeper' },
  { key: 'flexible', label: 'Anywhere' },
];

const SKILL_LEVELS = [
  { key: 'beginner', label: 'Beginner', desc: 'New to cricket or casual player' },
  { key: 'intermediate', label: 'Intermediate', desc: 'Regular club or league player' },
  { key: 'advanced', label: 'Advanced', desc: 'Competitive or representative level' },
];

// Deep cricket profile — one screen, four sections, optional. Users land
// here from Profile → "Complete Cricket Profile" after their first-time
// onboarding (which only captures name + role). Any field left blank is
// acceptable; the user can return and fill in more later.
export default function CricketProfileScreen() {
  const { user, updateProfile } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [primaryRole, setPrimaryRole] = useState(
    (user as any)?.primary_role || ''
  );
  const [battingPosition, setBattingPosition] = useState(
    (user as any)?.batting_position || ''
  );
  const [bowlingType, setBowlingType] = useState(
    (user as any)?.bowling_type || ''
  );
  const [fieldingPosition, setFieldingPosition] = useState(
    (user as any)?.fielding_position || ''
  );
  const [skillLevel, setSkillLevel] = useState(
    (user as any)?.skill_level || ''
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        primary_role: primaryRole || undefined,
        batting_position: battingPosition || undefined,
        bowling_type: bowlingType || undefined,
        fielding_position: fieldingPosition || undefined,
        skill_level: skillLevel || undefined,
      } as any);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const renderOption = (
    key: string,
    label: string,
    selected: boolean,
    onSelect: () => void,
    extra?: { emoji?: string; desc?: string }
  ) => (
    <TouchableOpacity
      key={key}
      style={[styles.option, selected && styles.optionSelected]}
      onPress={() => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        onSelect();
      }}
    >
      <View style={styles.optionContent}>
        {extra?.emoji && <Text style={styles.optionEmoji}>{extra.emoji}</Text>}
        <View style={{ flex: 1 }}>
          <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
            {label}
          </Text>
          {extra?.desc && <Text style={styles.optionDesc}>{extra.desc}</Text>}
        </View>
      </View>
      {selected && (
        <View style={styles.checkCircle}>
          <Check color="#000" size={14} />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cricket Profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.heroSubtitle}>
          All fields optional. Fill in what you want to share — it helps hosts
          pick balanced squads.
        </Text>

        <Text style={styles.sectionTitle}>Primary role</Text>
        {PRIMARY_ROLES.map((r) =>
          renderOption(
            r.key,
            r.label,
            primaryRole === r.key,
            () => setPrimaryRole(r.key),
            { emoji: r.emoji }
          )
        )}

        <Text style={styles.sectionTitle}>Batting position</Text>
        {BATTING_POSITIONS.map((b) =>
          renderOption(b.key, b.label, battingPosition === b.key, () =>
            setBattingPosition(b.key)
          )
        )}

        <Text style={styles.sectionTitle}>Bowling style</Text>
        {BOWLING_TYPES.map((b) =>
          renderOption(b.key, b.label, bowlingType === b.key, () =>
            setBowlingType(b.key)
          )
        )}

        <Text style={styles.sectionTitle}>Fielding zone</Text>
        {FIELDING_POSITIONS.map((f) =>
          renderOption(f.key, f.label, fieldingPosition === f.key, () =>
            setFieldingPosition(f.key)
          )
        )}

        <Text style={styles.sectionTitle}>Skill level</Text>
        {SKILL_LEVELS.map((s) =>
          renderOption(
            s.key,
            s.label,
            skillLevel === s.key,
            () => setSkillLevel(s.key),
            { desc: s.desc }
          )
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Save CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.cta}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : (
            <>
              <Check color="#000" size={20} />
              <Text style={styles.ctaText}>Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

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
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  heroSubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    lineHeight: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: DARK.cardBorder,
  },
  optionSelected: {
    borderColor: DARK.green,
    backgroundColor: DARK.green + '10',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  optionEmoji: {
    fontSize: 24,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.text,
  },
  optionLabelSelected: {
    color: DARK.green,
  },
  optionDesc: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    padding: 16,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  cta: {
    flexDirection: 'row',
    backgroundColor: DARK.green,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
});
