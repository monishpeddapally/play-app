import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { Smartphone, X } from 'lucide-react-native';

import Colors from '@/constants/colors';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';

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
      console.error('Send OTP error:', error);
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
      console.error('Verify OTP error:', error);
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
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
          >
            <X color={Colors.light.text} size={24} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Smartphone color={Colors.light.primary} size={48} />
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
                      placeholderTextColor={Colors.light.secondaryText}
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
                    <ActivityIndicator color="#FFFFFF" />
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
                    placeholderTextColor={Colors.light.secondaryText}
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
                    <ActivityIndicator color="#FFFFFF" />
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
        </View>
      </KeyboardAvoidingView>
      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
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
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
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
    color: Colors.light.text,
  },
  input: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: Colors.light.text,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingLeft: 16,
  },
  countryCodeContainer: {
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: Colors.light.border,
    marginRight: 12,
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 16,
    paddingRight: 16,
    fontSize: 16,
    color: Colors.light.text,
  },
  helperText: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 6,
  },
  otpInput: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 8,
  },
  authButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
    marginTop: 12,
  },
  authButtonDisabled: {
    opacity: 0.6,
  },
  authButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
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
    color: Colors.light.secondaryText,
  },
  switchLink: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.primary,
  },
});
