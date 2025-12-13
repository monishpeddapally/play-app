import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import {
  MapPin,
  Star,
  Clock,
  CheckCircle,
  X,
  Calendar,
  User,
  Mail,
  Lock,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { venues } from '@/mocks/venues';
import { useBookings } from '@/providers/BookingsProvider';
import { useUser } from '@/providers/UserProvider';

export default function VenueDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const venue = venues.find((v) => v.id === id);
  const { addBooking } = useBookings();
  const { isSignedIn, signIn, signUp, continueAsGuest } = useUser();

  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState('Today, 15 Dec');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authLoading, setAuthLoading] = useState(false);
  
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');

  if (!venue) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Venue not found</Text>
      </SafeAreaView>
    );
  }

  const handleSlotSelect = (slotId: string, available: boolean) => {
    if (!available) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSlot(slotId);
  };

  const handleBooking = async () => {
    if (!selectedSlot) {
      Alert.alert('Select Time', 'Please select a time slot to book');
      return;
    }

    if (!isSignedIn) {
      setShowAuthModal(true);
      return;
    }

    await completeBooking();
  };

  const completeBooking = async () => {
    const slot = venue.availableSlots.find((s) => s.id === selectedSlot);
    if (!slot) return;

    try {
      await addBooking({
        venueName: venue.name,
        sport: venue.sport,
        date: selectedDate,
        time: `${slot.time} - ${getEndTime(slot.time)}`,
        price: venue.price,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      Alert.alert(
        'Booking Confirmed! 🎉',
        `Your booking at ${venue.name} for ${slot.time} is confirmed.`,
        [
          {
            text: 'View Bookings',
            onPress: () => {
              router.back();
              setTimeout(() => {
                router.push('/(tabs)/bookings');
              }, 100);
            },
          },
          { text: 'OK', onPress: () => router.back() },
        ]
      );
    } catch {
      Alert.alert('Error', 'Failed to create booking. Please try again.');
    }
  };

  const handleSignIn = async () => {
    if (!signInEmail || !signInPassword) {
      Alert.alert('Missing Fields', 'Please enter email and password');
      return;
    }

    setAuthLoading(true);
    try {
      await signIn(signInEmail, signInPassword);
      setShowAuthModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await completeBooking();
    } catch {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!signUpName || !signUpEmail || !signUpPassword) {
      Alert.alert('Missing Fields', 'Please fill in all fields');
      return;
    }

    setAuthLoading(true);
    try {
      await signUp(signUpName, signUpEmail, signUpPassword);
      setShowAuthModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await completeBooking();
    } catch {
      Alert.alert('Error', 'Failed to sign up. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContinueAsGuest = async () => {
    continueAsGuest();
    setShowAuthModal(false);
    await completeBooking();
  };

  const getEndTime = (startTime: string) => {
    const hour = parseInt(startTime.split(':')[0]);
    const isPM = startTime.includes('PM');
    const nextHour = hour === 12 ? 1 : hour + 1;
    return `${nextHour}:00 ${isPM ? 'PM' : 'AM'}`;
  };

  return (
    <View style={styles.container}>
      <Modal
        visible={showAuthModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAuthModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <SafeAreaView style={styles.modalContent} edges={['top', 'bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowAuthModal(false)}
              >
                <X color={Colors.light.text} size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubtitle}>
                Sign in to save your bookings and access your profile
              </Text>

              {authMode === 'signup' && (
                <View style={styles.inputContainer}>
                  <User color={Colors.light.secondaryText} size={20} />
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name"
                    placeholderTextColor={Colors.light.secondaryText}
                    value={signUpName}
                    onChangeText={setSignUpName}
                    autoCapitalize="words"
                  />
                </View>
              )}

              <View style={styles.inputContainer}>
                <Mail color={Colors.light.secondaryText} size={20} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor={Colors.light.secondaryText}
                  value={authMode === 'signin' ? signInEmail : signUpEmail}
                  onChangeText={authMode === 'signin' ? setSignInEmail : setSignUpEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <Lock color={Colors.light.secondaryText} size={20} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor={Colors.light.secondaryText}
                  value={authMode === 'signin' ? signInPassword : signUpPassword}
                  onChangeText={authMode === 'signin' ? setSignInPassword : setSignUpPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity
                style={[styles.authButton, authLoading && styles.authButtonDisabled]}
                onPress={authMode === 'signin' ? handleSignIn : handleSignUp}
                disabled={authLoading}
              >
                <Text style={styles.authButtonText}>
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.guestButton}
                onPress={handleContinueAsGuest}
              >
                <Text style={styles.guestButtonText}>Continue as Guest</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchModeButton}
                onPress={() => {
                  setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={styles.switchModeText}>
                  {authMode === 'signin'
                    ? "Don't have an account? Sign Up"
                    : 'Already have an account? Sign In'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Image source={{ uri: venue.image }} style={styles.heroImage} />

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerMain}>
              <Text style={styles.venueName}>{venue.name}</Text>
              <View style={styles.ratingContainer}>
                <Star color="#FFB800" size={18} fill="#FFB800" />
                <Text style={styles.rating}>{venue.rating}</Text>
              </View>
            </View>
            <View style={styles.locationContainer}>
              <MapPin color={Colors.light.secondaryText} size={16} />
              <Text style={styles.locationText}>{venue.location}</Text>
              <Text style={styles.distance}>• {venue.distance}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceLabel}>Price per hour</Text>
              <Text style={styles.price}>${venue.price}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Amenities</Text>
            <View style={styles.amenitiesContainer}>
              {venue.amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityChip}>
                  <CheckCircle color={Colors.light.primary} size={16} />
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Available Slots</Text>
                <Text style={styles.sectionSubtitle}>{selectedDate}</Text>
              </View>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  Alert.alert(
                    'Select Date',
                    'Choose when you want to book:',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Today, 15 Dec',
                        onPress: () => setSelectedDate('Today, 15 Dec'),
                      },
                      {
                        text: 'Tomorrow, 16 Dec',
                        onPress: () => {
                          setSelectedDate('Tomorrow, 16 Dec');
                          setSelectedSlot(null);
                        },
                      },
                      {
                        text: 'Sat, 17 Dec',
                        onPress: () => {
                          setSelectedDate('Saturday, 17 Dec');
                          setSelectedSlot(null);
                        },
                      },
                    ]
                  );
                }}
              >
                <Calendar color={Colors.light.primary} size={18} />
                <Text style={styles.dateButtonText}>Change Date</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.slotsGrid}>
              {venue.availableSlots.map((slot) => (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.slotChip,
                    !slot.available && styles.slotChipDisabled,
                    selectedSlot === slot.id && styles.slotChipSelected,
                  ]}
                  onPress={() => handleSlotSelect(slot.id, slot.available)}
                  disabled={!slot.available}
                >
                  <Clock
                    color={
                      !slot.available
                        ? Colors.light.secondaryText
                        : selectedSlot === slot.id
                        ? '#FFFFFF'
                        : Colors.light.text
                    }
                    size={18}
                  />
                  <Text
                    style={[
                      styles.slotText,
                      !slot.available && styles.slotTextDisabled,
                      selectedSlot === slot.id && styles.slotTextSelected,
                    ]}
                  >
                    {slot.time}
                  </Text>
                  {!slot.available && (
                    <View style={styles.bookedBadge}>
                      <X color="#FF3B30" size={12} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.bottomSpacing} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Text style={styles.footerLabel}>Total Amount</Text>
          <Text style={styles.footerPrice}>${venue.price}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.bookButton,
            !selectedSlot && styles.bookButtonDisabled,
          ]}
          onPress={handleBooking}
          disabled={!selectedSlot}
        >
          <Text style={styles.bookButtonText}>Book Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  heroImage: {
    width: '100%',
    height: 280,
    backgroundColor: '#E5E5EA',
  },
  content: {
    flex: 1,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  venueName: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
    marginRight: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  rating: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 6,
  },
  locationText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  distance: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  priceLabel: {
    fontSize: 15,
    color: Colors.light.secondaryText,
    fontWeight: '500',
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  amenitiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  amenityText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  dateButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.border,
    gap: 8,
    minWidth: 110,
  },
  slotChipDisabled: {
    backgroundColor: Colors.light.background,
    opacity: 0.5,
  },
  slotChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  slotText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  slotTextDisabled: {
    color: Colors.light.secondaryText,
  },
  slotTextSelected: {
    color: '#FFFFFF',
  },
  bookedBadge: {
    marginLeft: 'auto',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.light.card,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: 16,
  },
  footerInfo: {
    flex: 1,
  },
  footerLabel: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginBottom: 4,
  },
  footerPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
  bookButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  bookButtonDisabled: {
    opacity: 0.5,
  },
  bookButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  errorText: {
    fontSize: 18,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    marginTop: 40,
  },
  bottomSpacing: {
    height: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  modalContent: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  modalSubtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    marginBottom: 24,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    paddingHorizontal: 16,
    height: 56,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: Colors.light.text,
  },
  authButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  authButtonDisabled: {
    opacity: 0.5,
  },
  authButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.light.border,
  },
  dividerText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginHorizontal: 16,
  },
  guestButton: {
    backgroundColor: Colors.light.card,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.light.border,
  },
  guestButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  switchModeButton: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  switchModeText: {
    fontSize: 15,
    color: Colors.light.primary,
    fontWeight: '600',
  },
});
