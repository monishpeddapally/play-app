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
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { Smartphone, X } from 'lucide-react-native';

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

export default function AuthScreen() {
  // Deferred-auth params let a guest action (e.g. "Request to Join") deep-link
  // the user back to their original intent after OTP success. Set by any
  // screen that pushes to /auth with query params:
  //   router.push({ pathname: '/auth', params: { redirectTo: `/game/${id}`, intent: 'join' } })
  const { redirectTo, intent } = useLocalSearchParams<{
    redirectTo?: string;
    intent?: string;
  }>();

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
      const result = await verifyOtp(formattedPhone, otp);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);

      // First-time user? Route through the lightweight (name + role)
      // onboarding before dropping them back into the app.
      const isNewUser = !result?.profile?.onboarding_completed;

      if (isNewUser) {
        // Pass the original intent through onboarding so it can redirect
        // afterwards rather than dropping the user back onto auth.
        router.replace({
          pathname: '/onboarding',
          params: redirectTo
            ? { redirectTo: String(redirectTo), intent: String(intent || '') }
            : {},
        } as any);
        return;
      }

      // Returning user — go straight to wherever they were headed (or back
      // to the previous screen if no intent was recorded).
      if (redirectTo) {
        router.replace(String(redirectTo) as any);
      } else {
        router.back();
      }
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
        style={styles.keyboardView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
          >
            <X color={DARK.text} size={24} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.iconContainer}>
            <Smartphone color={DARK.green} size={48} />
          </View>

          <Text style={styles.title}>
            {step === 'phone' ? 'Welcome' : 'Verify Code'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'phone'
              ? 'Enter your phone number to sign in or sign up'
              : `Enter the 6-digit code sent to +1 ${phoneNumber}`}
          </Text>

          <View style={styles.form}>
            {step === 'phone' ? (
              <>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Phone Number</Text>
                  <View style={styles.phoneInputWrapper}>
                    <View style={styles.countryCodeContainer}>
                      <Text style={styles.countryCodeText}>+1</Text>
                    </View>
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
                      placeholderTextColor={DARK.secondaryText}
                      keyboardType="phone-pad"
                      autoComplete="tel"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.authButton, isAuthenticating && styles.authButtonDisabled]}
                  onPress={handleSendOtp}
                  disabled={isAuthenticating}
                >
                  {isAuthenticating ? (
                    <ActivityIndicator color="#000" />
                  ) : (
                    <Text style={styles.authButtonText}>Send Code</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Verification Code</Text>
                  <TextInput
                    style={[styles.input, styles.otpInput]}
                    value={otp}
                    onChangeText={(text) => setOtp(text.replace(/\D/g, ''))}
                    placeholder="000000"
                    placeholderTextColor={DARK.secondaryText}
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus
                  />
                </View>

                <TouchableOpacity
                  style={[styles.authButton, isAuthenticating && styles.authButtonDisabled]}
                  onPress={handleVerifyOtp}
                  disabled={isAuthenticating}
                >
                  {isAuthenticating ? (
                    <ActivityIndicator color="#000" />
                  ) : (
                    <Text style={styles.authButtonText}>Verify & Continue</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.switchContainer}>
                  <TouchableOpacity
                    onPress={() => {
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                      setStep('phone');
                      setOtp('');
                    }}
                  >
                    <Text style={styles.switchLink}>Change phone number</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.switchContainer}>
                  <Text style={styles.switchText}>Didn&apos;t receive code?</Text>
                  <TouchableOpacity
                    onPress={() => {
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                      handleSendOtp();
                    }}
                    disabled={isAuthenticating}
                  >
                    <Text style={styles.switchLink}>Resend</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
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
    backgroundColor: DARK.bg,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'flex-end',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: DARK.card,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: DARK.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: DARK.secondaryText,
    textAlign: 'center',
    marginBottom: 40,
  },
  form: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.text,
  },
  input: {
    backgroundColor: DARK.card,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: DARK.text,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    paddingLeft: 16,
  },
  countryCodeContainer: {
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: DARK.cardBorder,
    marginRight: 12,
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.text,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 16,
    paddingRight: 16,
    fontSize: 16,
    color: DARK.text,
    letterSpacing: 0,
  },
  otpInput: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 8,
  },
  authButton: {
    backgroundColor: DARK.green,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  authButtonDisabled: {
    opacity: 0.6,
  },
  authButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
  },
  switchText: {
    fontSize: 15,
    color: DARK.secondaryText,
  },
  switchLink: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK.green,
  },
});
