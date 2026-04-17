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
import { ChevronLeft, ArrowRight, Check } from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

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
      activeOpacity={0.7}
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
            <View style={styles.glassCard}>
              {PRIMARY_ROLES.map((r, i) => (
                <View key={r.key}>
                  {renderOption(r.key, r.label, primaryRole === r.key, () => setPrimaryRole(r.key), { emoji: r.emoji })}
                  {i < PRIMARY_ROLES.length - 1 && <View style={styles.optionSeparator} />}
                </View>
              ))}
            </View>
          </>
        );
      case 'batting':
        return (
          <>
            <Text style={styles.stepTitle}>Preferred batting position?</Text>
            <Text style={styles.stepSubtitle}>Where do you like to bat in the order</Text>
            <View style={styles.glassCard}>
              {BATTING_POSITIONS.map((b, i) => (
                <View key={b.key}>
                  {renderOption(b.key, b.label, battingPosition === b.key, () => setBattingPosition(b.key))}
                  {i < BATTING_POSITIONS.length - 1 && <View style={styles.optionSeparator} />}
                </View>
              ))}
            </View>
          </>
        );
      case 'bowling':
        return (
          <>
            <Text style={styles.stepTitle}>Bowling style?</Text>
            <Text style={styles.stepSubtitle}>Your primary bowling type</Text>
            <View style={styles.glassCard}>
              {BOWLING_TYPES.map((b, i) => (
                <View key={b.key}>
                  {renderOption(b.key, b.label, bowlingType === b.key, () => setBowlingType(b.key))}
                  {i < BOWLING_TYPES.length - 1 && <View style={styles.optionSeparator} />}
                </View>
              ))}
            </View>
          </>
        );
      case 'fielding':
        return (
          <>
            <Text style={styles.stepTitle}>Preferred fielding zone?</Text>
            <Text style={styles.stepSubtitle}>Where do you prefer to field</Text>
            <View style={styles.glassCard}>
              {FIELDING_POSITIONS.map((f, i) => (
                <View key={f.key}>
                  {renderOption(f.key, f.label, fieldingPosition === f.key, () => setFielddingPosition(f.key))}
                  {i < FIELDING_POSITIONS.length - 1 && <View style={styles.optionSeparator} />}
                </View>
              ))}
            </View>
          </>
        );
      case 'skill':
        return (
          <>
            <Text style={styles.stepTitle}>Your skill level?</Text>
            <Text style={styles.stepSubtitle}>Be honest — it helps match you with the right games</Text>
            <View style={styles.glassCard}>
              {SKILL_LEVELS.map((s, i) => (
                <View key={s.key}>
                  {renderOption(s.key, s.label, skillLevel === s.key, () => setSkillLevel(s.key), { desc: s.desc })}
                  {i < SKILL_LEVELS.length - 1 && <View style={styles.optionSeparator} />}
                </View>
              ))}
            </View>
          </>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header — iOS 26 back chevron + skip */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} hitSlop={8}>
          <ChevronLeft color={Colors.tint} size={22} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar — iOS 26 continuous track */}
      <View style={styles.progressTrack}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressSegment,
              i <= currentStep && styles.progressSegmentActive,
            ]}
          />
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {renderStep()}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.ctaButton, !canProceed() && styles.ctaDisabled]}
          onPress={handleNext}
          disabled={!canProceed() || saving}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : currentStep === STEPS.length - 1 ? (
            <>
              <Check color="#000" size={18} />
              <Text style={styles.ctaText}>Complete</Text>
            </>
          ) : (
            <>
              <Text style={styles.ctaText}>Next</Text>
              <ArrowRight color="#000" size={18} />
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
    backgroundColor: Colors.bg,
  },

  // Header — iOS 26 inline back + skip
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  skipText: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },

  // Progress
  progressTrack: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    gap: 4,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.tertiaryLabel,
  },
  progressSegmentActive: {
    backgroundColor: Colors.tint,
  },

  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.sm,
  },

  // Step title
  stepTitle: {
    ...Typography.title1,
    color: Colors.label,
    marginBottom: Spacing.sm,
  },
  stepSubtitle: {
    ...Typography.body,
    color: Colors.secondaryLabel,
    marginBottom: Spacing.xl,
  },

  // Glass card for options
  glassCard: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },

  // Option rows inside glass card
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: Layout.screenPadding,
    minHeight: 44,
  },
  optionSelected: {
    backgroundColor: Colors.tintMuted,
  },
  optionSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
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
    ...Typography.body,
    color: Colors.label,
  },
  optionLabelSelected: {
    color: Colors.tint,
    fontWeight: '600',
  },
  optionDesc: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.tint,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 12,
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: Colors.tint,
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  ctaDisabled: {
    backgroundColor: Colors.tertiaryLabel,
  },
  ctaText: {
    ...Typography.headline,
    color: '#000',
  },
});
