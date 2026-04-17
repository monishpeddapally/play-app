import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { X } from 'lucide-react-native';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

export default function AuthScreen() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const { signInWithPhone, verifyOtp, isAuthenticating } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const formatPhoneNumber = (text: string) => {
    let cleaned = text.replace(/\D/g, '');
    
    if (cleaned.startsWith('1') && cleaned.length === 11) {
      cleaned = cleaned.slice(1);
    }
    
    if (cleaned.length <= 3) {
      return cleaned;
    } else if (cleaned.length <= 6) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    } else {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
    }
  };

  const handleSendOtp = async () => {
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    if (cleaned.length < 10) {
      showAlert('Invalid Phone Number', 'Please enter a valid 10-digit phone number');
      return;
    }

    const formattedPhone = `+1${cleaned}`;
    
    try {
      await signInWithPhone(formattedPhone);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      setStep('otp');
    } catch (error: any) {
      console.warn('Send OTP error:', error);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
      showAlert('Error', error?.message || 'Failed to send OTP');
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      showAlert('Invalid OTP', 'Please enter the 6-digit code');
      return;
    }

    const cleaned = phoneNumber.replace(/\D/g, '');
    const formattedPhone = `+1${cleaned}`;

    try {
      await verifyOtp(formattedPhone, otp);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error: any) {
      console.warn('Verify OTP error:', error);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
      showAlert('Error', error?.message || 'Invalid or expired code');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={{ flex: 1 }}>
        {/* Header — iOS 26 minimal, text-button close */}
        <View style={styles.header}>
          <View style={{ width: 44 }} />
          <Text style={styles.headerTitle}>
            {step === 'phone' ? 'Sign In' : 'Verify'}
          </Text>
          <TouchableOpacity
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            hitSlop={8}
          >
            <X color={Colors.secondaryLabel} size={22} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Title area */}
          <View style={styles.titleArea}>
            <Text style={styles.title}>
              {step === 'phone' ? 'Welcome' : 'Verify Code'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 'phone'
                ? 'Enter your phone number to get started'
                : `Enter the 6-digit code sent to +1 ${phoneNumber}`}
            </Text>
          </View>

          {/* Form — iOS 26 glass card */}
          <View style={styles.glassCard}>
            {step === 'phone' ? (
              <>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <View style={styles.phoneInputWrapper}>
                  <Text style={styles.countryCode}>+1</Text>
                  <View style={styles.phoneDivider} />
                  <TextInput
                    style={styles.phoneInput}
                    value={phoneNumber}
                    onChangeText={(text) => {
                      const cleaned = text.replace(/\D/g, '');
                      const formattedNumber = formatPhoneNumber(cleaned);
                      if (formattedNumber.replace(/\D/g, '').length <= 10) {
                        setPhoneNumber(formattedNumber);
                      }
                    }}
                    placeholder="(555) 123-4567"
                    placeholderTextColor={Colors.tertiaryLabel}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.inputLabel}>Verification Code</Text>
                <TextInput
                  style={styles.otpInput}
                  value={otp}
                  onChangeText={(text) => setOtp(text.replace(/\D/g, ''))}
                  placeholder="000000"
                  placeholderTextColor={Colors.tertiaryLabel}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                />
              </>
            )}
          </View>

          {/* CTA */}
          <TouchableOpacity
            style={[styles.ctaButton, isAuthenticating && styles.ctaDisabled]}
            onPress={step === 'phone' ? handleSendOtp : handleVerifyOtp}
            disabled={isAuthenticating}
          >
            {isAuthenticating ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.ctaText}>
                {step === 'phone' ? 'Send Code' : 'Verify & Continue'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Secondary actions for OTP step */}
          {step === 'otp' && (
            <View style={styles.secondaryActions}>
              <TouchableOpacity
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  setStep('phone');
                  setOtp('');
                }}
              >
                <Text style={styles.linkText}>Change phone number</Text>
              </TouchableOpacity>

              <View style={styles.resendRow}>
                <Text style={styles.secondaryText}>Didn&apos;t receive code?</Text>
                <TouchableOpacity
                  onPress={() => {
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    handleSendOtp();
                  }}
                  disabled={isAuthenticating}
                >
                  <Text style={styles.linkText}> Resend</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
        </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 14,
  },
  headerTitle: {
    ...Typography.headline,
    color: Colors.label,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: Layout.screenPadding,
    paddingTop: 40,
    paddingBottom: 40,
  },

  // Title area
  titleArea: {
    marginBottom: 32,
  },
  title: {
    ...Typography.largeTitle,
    color: Colors.label,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },

  // Glass card
  glassCard: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    padding: Layout.screenPadding,
    marginBottom: Spacing.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },

  inputLabel: {
    ...Typography.footnote,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },

  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    borderRadius: 8,
    paddingLeft: 14,
  },
  countryCode: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.label,
    paddingRight: 12,
  },
  phoneDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    backgroundColor: Colors.separator,
    marginRight: 12,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: 14,
    ...Typography.body,
    color: Colors.label,
    letterSpacing: 0,
  },

  otpInput: {
    backgroundColor: Colors.bg,
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 14,
    fontSize: 24,
    fontWeight: '600',
    color: Colors.label,
    textAlign: 'center',
    letterSpacing: 8,
  },

  // CTA
  ctaButton: {
    backgroundColor: Colors.tint,
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaDisabled: {
    opacity: 0.5,
  },
  ctaText: {
    ...Typography.headline,
    color: '#000',
  },

  // Secondary actions
  secondaryActions: {
    alignItems: 'center',
    gap: 16,
    marginTop: Spacing.xxl,
  },
  linkText: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.tint,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryText: {
    ...Typography.subheadline,
    color: Colors.secondaryLabel,
  },
});
