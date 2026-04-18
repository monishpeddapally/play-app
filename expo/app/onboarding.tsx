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
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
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

type Step = 'role' | 'batting' | 'bowling' | 'fielding' | 'skill';
const STEPS: Step[] = ['role', 'batting', 'bowling', 'fielding', 'skill'];

export default function OnboardingScreen() {
  const { updateProfile } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [currentStep, setCurrentStep] = useState(0);
  const [primaryRole, setPrimaryRole] = useState('');
  const [battingPosition, setBattingPosition] = useState('');
  const [bowlingType, setBowlingType] = useState('');
  const [fieldingPosition, setFielddingPosition] = useState('');
  const [skillLevel, setSkillLevel] = useState('');
  const [saving, setSaving] = useState(false);

  const step = STEPS[currentStep];

  const canProceed = () => {
    switch (step) {
      case 'role': return !!primaryRole;
      case 'batting': return !!battingPosition;
      case 'bowling': return !!bowlingType;
      case 'fielding': return !!fieldingPosition;
      case 'skill': return !!skillLevel;
    }
  };

  const handleNext = async () => {
    if (!canProceed()) return;

    if (currentStep < STEPS.length - 1) {
      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
      setCurrentStep(currentStep + 1);
    } else {
      // Save profile
      setSaving(true);
      try {
        await updateProfile({
          primary_role: primaryRole,
          batting_position: battingPosition,
          bowling_type: bowlingType,
          fielding_position: fieldingPosition,
          skill_level: skillLevel,
          onboarding_completed: true,
        } as any);
        safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
        router.back();
      } catch (e: any) {
        showAlert('Error', e.message || 'Failed to save profile');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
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
          <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{label}</Text>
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

  const renderStep = () => {
    switch (step) {
      case 'role':
        return (
          <>
            <Text style={styles.stepTitle}>What's your primary role?</Text>
            <Text style={styles.stepSubtitle}>This helps hosts build balanced teams</Text>
            {PRIMARY_ROLES.map(r => renderOption(r.key, r.label, primaryRole === r.key, () => setPrimaryRole(r.key), { emoji: r.emoji }))}
          </>
        );
      case 'batting':
        return (
          <>
            <Text style={styles.stepTitle}>Preferred batting position?</Text>
            <Text style={styles.stepSubtitle}>Where do you like to bat in the order</Text>
            {BATTING_POSITIONS.map(b => renderOption(b.key, b.label, battingPosition === b.key, () => setBattingPosition(b.key)))}
          </>
        );
      case 'bowling':
        return (
          <>
            <Text style={styles.stepTitle}>Bowling style?</Text>
            <Text style={styles.stepSubtitle}>Your primary bowling type</Text>
            {BOWLING_TYPES.map(b => renderOption(b.key, b.label, bowlingType === b.key, () => setBowlingType(b.key)))}
          </>
        );
      case 'fielding':
        return (
          <>
            <Text style={styles.stepTitle}>Preferred fielding zone?</Text>
            <Text style={styles.stepSubtitle}>Where do you prefer to field</Text>
            {FIELDING_POSITIONS.map(f => renderOption(f.key, f.label, fieldingPosition === f.key, () => setFielddingPosition(f.key)))}
          </>
        );
      case 'skill':
        return (
          <>
            <Text style={styles.stepTitle}>Your skill level?</Text>
            <Text style={styles.stepSubtitle}>Be honest — it helps match you with the right games</Text>
            {SKILL_LEVELS.map(s => renderOption(s.key, s.label, skillLevel === s.key, () => setSkillLevel(s.key), { desc: s.desc }))}
          </>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <ArrowLeft color={DARK.text} size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cricket Profile</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i <= currentStep && styles.progressDotActive,
            ]}
          />
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {renderStep()}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.nextBtn, !canProceed() && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!canProceed() || saving}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : currentStep === STEPS.length - 1 ? (
            <>
              <Check color="#000" size={20} />
              <Text style={styles.nextBtnText}>Complete</Text>
            </>
          ) : (
            <>
              <Text style={styles.nextBtnText}>Next</Text>
              <ArrowRight color="#000" size={20} />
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
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 6,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: DARK.cardBorder,
  },
  progressDotActive: {
    backgroundColor: DARK.green,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: DARK.text,
    marginBottom: 6,
  },
  stepSubtitle: {
    fontSize: 15,
    color: DARK.secondaryText,
    marginBottom: 24,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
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
    fontSize: 28,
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
  nextBtn: {
    flexDirection: 'row',
    backgroundColor: DARK.green,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  nextBtnDisabled: {
    backgroundColor: DARK.cardBorder,
  },
  nextBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
});
