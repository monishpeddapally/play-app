import { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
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

// Fast-path onboarding: just the two fields we really need on day one
// (name + primary role). The deeper cricket profile — batting position,
// bowling style, fielding zone, skill level — is accessible anytime from
// Profile → "Complete Cricket Profile" and is deliberately *not* forced
// during sign-up. Ask for less, get more users through the door.
export default function OnboardingScreen() {
  // Deferred-auth: if the user hit "Request to Join" on a game, the auth
  // screen forwarded those params here so we can return them to their
  // original destination after onboarding.
  const { redirectTo } = useLocalSearchParams<{
    redirectTo?: string;
    intent?: string;
  }>();

  const { user, updateProfile } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState(user?.name || '');
  const nameInputRef = useRef<TextInput>(null);

  // When the user taps the name field we want the whole current value
  // selected, so the next keystroke replaces it instead of appending.
  // selectTextOnFocus handles iOS natively; on Android we reinforce with a
  // setNativeProps call on the next tick (some RN/Android combos ignore the
  // prop until focus settles).
  const handleNameFocus = () => {
    if (Platform.OS === 'android') {
      const len = name.length;
      if (len > 0) {
        requestAnimationFrame(() => {
          nameInputRef.current?.setNativeProps({
            selection: { start: 0, end: len },
          });
        });
      }
    }
  };
  const [primaryRole, setPrimaryRole] = useState(
    (user as any)?.primary_role || ''
  );
  const [saving, setSaving] = useState(false);

  const canSave = name.trim().length >= 2 && primaryRole.length > 0;

  // After onboarding (save or skip), drop the user where they originally
  // wanted to go. Fallback to the home tab if we have no intent recorded —
  // router.back() would send them back to /auth, which is wrong.
  const navigateNext = () => {
    if (redirectTo) {
      router.replace(String(redirectTo) as any);
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        primary_role: primaryRole,
        onboarding_completed: true,
      } as any);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      navigateNext();
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    navigateNext();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {/* Header — no back button: this screen only appears right after
            a successful OTP verification, so "back" would send them to the
            auth screen. Skip lets them bypass; the CTA saves and continues. */}
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text style={styles.headerTitle}>Welcome to Play</Text>
          <TouchableOpacity onPress={handleSkip}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <Text style={styles.heroTitle}>{`Let's get you on the pitch`}</Text>
          <Text style={styles.heroSubtitle}>
            Two quick questions. You can fill in the rest of your cricket
            profile later from the Profile tab.
          </Text>

          {/* Name */}
          <Text style={styles.fieldLabel}>What should we call you?</Text>
          <TextInput
            ref={nameInputRef}
            style={styles.input}
            value={name}
            onChangeText={setName}
            onFocus={handleNameFocus}
            selectTextOnFocus
            placeholder="Your name"
            placeholderTextColor={DARK.secondaryText}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
            blurOnSubmit
          />

          {/* Primary role */}
          <Text style={[styles.fieldLabel, { marginTop: 28 }]}>
            {`What's your primary role?`}
          </Text>
          <Text style={styles.fieldHint}>Helps hosts build balanced teams</Text>
          <View style={styles.roleGrid}>
            {PRIMARY_ROLES.map((r) => {
              const selected = primaryRole === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  style={[styles.roleCard, selected && styles.roleCardSelected]}
                  onPress={() => {
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    setPrimaryRole(r.key);
                  }}
                >
                  <Text style={styles.roleEmoji}>{r.emoji}</Text>
                  <Text
                    style={[
                      styles.roleLabel,
                      selected && styles.roleLabelSelected,
                    ]}
                  >
                    {r.label}
                  </Text>
                  {selected && (
                    <View style={styles.checkCircle}>
                      <Check color="#000" size={12} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Bottom CTA — paddingBottom uses the safe-area inset so the button
            clears the home indicator. KeyboardAvoidingView handles lifting it
            above the keyboard when one is up. */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <TouchableOpacity
            style={[styles.cta, !canSave && styles.ctaDisabled]}
            onPress={() => {
              Keyboard.dismiss();
              handleSave();
            }}
            disabled={!canSave || saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Check color="#000" size={20} />
                <Text style={styles.ctaText}>{`Let's play`}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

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
  headerSpacer: {
    width: 48,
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 15,
    color: DARK.secondaryText,
    lineHeight: 21,
    marginBottom: 32,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: DARK.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  fieldHint: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginBottom: 12,
    marginTop: -4,
  },
  input: {
    backgroundColor: DARK.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    fontWeight: '700',
    color: DARK.text,
    borderWidth: 1.5,
    borderColor: DARK.cardBorder,
    letterSpacing: 0,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  roleCard: {
    flexGrow: 1,
    flexBasis: '47%',
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: DARK.cardBorder,
    position: 'relative',
  },
  roleCardSelected: {
    borderColor: DARK.green,
    backgroundColor: DARK.green + '10',
  },
  roleEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  roleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.text,
  },
  roleLabelSelected: {
    color: DARK.green,
  },
  checkCircle: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
    backgroundColor: DARK.bg,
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
  ctaDisabled: {
    backgroundColor: DARK.cardBorder,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
});
