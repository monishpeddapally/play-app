import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  User,
  Settings,
  Bell,
  CreditCard,
  HelpCircle,
  Star,
  ChevronRight,
  Trophy,
  Target,
  Award,
  CalendarCheck,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useUser } from '@/providers/UserProvider';
import { usePayment } from '@/providers/PaymentProvider';
import { validateEmail, EmailValidationResult } from '@/utils/emailValidation';
import { router } from 'expo-router';

export default function ProfileScreen() {
  const { user, isGuest, signOut, updateProfile } = useUser();
  const { paymentMethods, deletePaymentMethod, isLoading: isPaymentLoading } = usePayment();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [emailValidation, setEmailValidation] = useState<EmailValidationResult | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const validation = validateEmail(email.trim());
    if (!validation.isValid) {
      Alert.alert('Invalid Email', validation.error || 'Please enter a valid email address');
      return;
    }

    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setEmailValidation(null);
    setEmailTouched(false);
    setIsEditing(false);
  };

  const menuItems = [
    {
      icon: CalendarCheck,
      label: 'My Bookings',
      subtitle: 'View all bookings',
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/(tabs)/bookings');
      },
    },
    {
      icon: Settings,
      label: 'Settings',
      subtitle: 'App preferences',
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert('Settings', 'Configure your app preferences, notifications, and privacy settings here.');
      },
    },
    {
      icon: Bell,
      label: 'Notifications',
      subtitle: 'Manage alerts',
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert('Notifications', 'Manage your notification preferences for bookings and updates.');
      },
    },
    {
      icon: CreditCard,
      label: 'Payment Methods',
      subtitle: `${paymentMethods.length} card${paymentMethods.length !== 1 ? 's' : ''} saved`,
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (isGuest) {
          Alert.alert('Sign In Required', 'Please sign in to manage payment methods.');
          return;
        }
        setShowPaymentMethods(true);
      },
    },
    {
      icon: Star,
      label: 'Rate Us',
      subtitle: 'Share your feedback',
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert(
          'Rate Our App',
          'Enjoying the app? Please rate us on the App Store!',
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Rate Now', onPress: () => Alert.alert('Thank you!', 'Your feedback means a lot to us!') },
          ]
        );
      },
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      subtitle: 'FAQs & contact',
      action: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert('Help & Support', 'Need help? Contact us:\n\nEmail: support@venueapp.com\nPhone: 1-800-VENUES\n\nOr visit our FAQ section.');
      },
    },
  ];

  const stats = [
    { icon: Trophy, label: 'Games', value: user?.stats.games.toString() || '0' },
    { icon: Target, label: 'Hours', value: user?.stats.hours.toString() || '0' },
    { icon: Award, label: 'Level', value: user?.stats.level || 'Guest' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <User color="#FFFFFF" size={40} />
            </View>
            {!isEditing && (
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsEditing(true);
                }}
              >
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {isEditing ? (
            <View style={styles.editForm}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={Colors.light.secondaryText}
                />
              </View>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={[
                    styles.input,
                    emailTouched && emailValidation && !emailValidation.isValid && styles.inputError,
                    emailTouched && emailValidation?.isValid && styles.inputSuccess,
                  ]}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (text.trim()) {
                      setEmailValidation(validateEmail(text.trim()));
                    } else {
                      setEmailValidation(null);
                    }
                  }}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="Enter your email"
                  placeholderTextColor={Colors.light.secondaryText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {emailTouched && emailValidation && !emailValidation.isValid && (
                  <Text style={styles.errorText}>{emailValidation.error}</Text>
                )}
                {emailValidation?.suggestion && (
                  <TouchableOpacity
                    onPress={() => {
                      setEmail(emailValidation.suggestion!);
                      setEmailValidation(validateEmail(emailValidation.suggestion!));
                    }}
                  >
                    <Text style={styles.suggestionText}>Tap to use: {emailValidation.suggestion}</Text>
                  </TouchableOpacity>
                )}
                {emailTouched && emailValidation?.isValid && (
                  <Text style={styles.successText}>Email looks good!</Text>
                )}
              </View>
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancel}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.name}>{isGuest ? 'Guest User' : user?.name}</Text>
              <Text style={styles.email}>{isGuest ? 'Sign in to save your data' : user?.email}</Text>
              
              {isGuest && (
                <TouchableOpacity
                  style={styles.signInButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push('/auth');
                  }}
                >
                  <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <View style={styles.statsContainer}>
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <View key={index} style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <IconComponent color={Colors.light.primary} size={24} />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            );
          })}
        </View>



        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {menuItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={item.action}
              >
                <View style={styles.menuIconContainer}>
                  <IconComponent color={Colors.light.text} size={22} />
                </View>
                <View style={styles.menuTextContainer}>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
                <ChevronRight color={Colors.light.secondaryText} size={20} />
              </TouchableOpacity>
            );
          })}
        </View>

        {!isGuest && (
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                      await signOut();
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      Alert.alert('Signed Out', 'You have been signed out successfully.');
                    },
                  },
                ]
              );
            }}
          >
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {showPaymentMethods && (
        <View style={styles.modalOverlay}>
          <View style={styles.paymentMethodsModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment Methods</Text>
              <TouchableOpacity
                onPress={() => setShowPaymentMethods(false)}
                style={styles.closeModalButton}
              >
                <Text style={styles.closeModalText}>×</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {paymentMethods.length === 0 ? (
                <View style={styles.emptyPaymentMethods}>
                  <CreditCard color={Colors.light.secondaryText} size={48} />
                  <Text style={styles.emptyText}>No payment methods</Text>
                  <Text style={styles.emptySubtext}>Add a card during checkout</Text>
                </View>
              ) : (
                paymentMethods.map((method) => (
                  <View key={method.id} style={styles.paymentMethodCard}>
                    <View style={styles.paymentMethodInfo}>
                      <View style={styles.cardIconContainer}>
                        <CreditCard color={Colors.light.text} size={20} />
                      </View>
                      <View style={styles.cardDetails}>
                        <Text style={styles.cardBrand}>
                          {method.card?.brand.toUpperCase()} •••• {method.card?.last4}
                        </Text>
                        <Text style={styles.cardExpiry}>
                          Expires {method.card?.expMonth}/{method.card?.expYear}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        Alert.alert(
                          'Remove Card',
                          `Remove ${method.card?.brand.toUpperCase()} ending in ${method.card?.last4}?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: async () => {
                                try {
                                  await deletePaymentMethod(method.id);
                                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                                } catch {
                                  Alert.alert('Error', 'Failed to remove payment method');
                                }
                              },
                            },
                          ]
                        );
                      }}
                      disabled={isPaymentLoading}
                    >
                      <Text style={styles.deleteButtonText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.addCardButton}
              onPress={() => {
                setShowPaymentMethods(false);
                Alert.alert('Add Card', 'Cards are automatically saved when you make a booking.');
              }}
            >
              <Text style={styles.addCardButtonText}>Cards are saved during checkout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  editButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.text,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  email: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },

  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  signInButton: {
    marginTop: 16,
    backgroundColor: Colors.light.primary,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  signInText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutButton: {
    marginHorizontal: 20,
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF3B30',
  },
  bottomSpacing: {
    height: 120,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  paymentMethodsModal: {
    backgroundColor: Colors.light.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
  },
  closeModalButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalText: {
    fontSize: 32,
    fontWeight: '300',
    color: Colors.light.secondaryText,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  emptyPaymentMethods: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 8,
  },
  paymentMethodCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  paymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardDetails: {
    marginLeft: 12,
    flex: 1,
  },
  cardBrand: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  cardExpiry: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  deleteButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.background,
  },
  deleteButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF3B30',
  },
  addCardButton: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: Colors.light.card,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.light.border,
    borderStyle: 'dashed',
  },
  addCardButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  editForm: {
    width: '100%',
    gap: 16,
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
    borderRadius: 14,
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
  inputError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  inputSuccess: {
    borderColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  errorText: {
    fontSize: 13,
    color: '#FF3B30',
    marginTop: 6,
    fontWeight: '500',
  },
  successText: {
    fontSize: 13,
    color: '#34C759',
    marginTop: 6,
    fontWeight: '500',
  },
  suggestionText: {
    fontSize: 13,
    color: Colors.light.primary,
    marginTop: 6,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.light.background,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  saveButton: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
