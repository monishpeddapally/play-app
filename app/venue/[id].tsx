import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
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
  Dimensions,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router, Href } from 'expo-router';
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
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Shield,
  Wifi,
} from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString } from '@/lib/date-utils';
import Colors from '@/constants/colors';
import { useBookings } from '@/providers/BookingsProvider';
import { useUser } from '@/providers/UserProvider';
import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase-client';
import { useStripe, CardField } from '@/lib/stripe';
import { createPaymentIntent, createBooking } from '@/lib/supabase-functions';

export default function VenueDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const venueQuery = useQuery({
    queryKey: ['venue', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });

  const venue = venueQuery.data;
  const { addBooking } = useBookings();
  const { isSignedIn } = useUser();
  const { confirmPayment } = useStripe();
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [cardDetails, setCardDetails] = useState<any>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [billingZip, setBillingZip] = useState('');
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [membershipId, setMembershipId] = useState('');
  const [selectedSportFilter, setSelectedSportFilter] = useState('All');

  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const slotsQuery = useQuery({
    queryKey: ['slots', id, toLocalDateString(selectedDate)],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from('venue_slots')
        .select('*')
        .eq('venue_id', id)
        .eq('date', toLocalDateString(selectedDate))
        .order('start_time', { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [showUnavailable, setShowUnavailable] = useState(false);
  
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const carouselRef = useRef<FlatList>(null);
  const paymentScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!showPaymentModal || Platform.OS === 'web') return;

    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setTimeout(() => {
          const keyboardHeight = e.endCoordinates.height;
          paymentScrollRef.current?.scrollTo({ 
            y: Math.max(150, keyboardHeight - 300), 
            animated: true 
          });
        }, 100);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
    };
  }, [showPaymentModal]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const days: (Date | null)[] = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  }, [calendarMonth]);

  // Convert any time string to 24-hour number for sorting (e.g. "6:00 AM" → 6, "14:00" → 14)
  const timeTo24Hour = useCallback((timeStr: string): number => {
    if (!timeStr) return 0;
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
    if (!match) return 0;
    let hour = parseInt(match[1]);
    const period = match[3]?.toUpperCase();
    if (period) {
      if (period === 'PM' && hour !== 12) hour += 12;
      else if (period === 'AM' && hour === 12) hour = 0;
    }
    return hour;
  }, []);

  // Normalize time to 12-hour AM/PM format (e.g. "14:00" → "2:00 PM", "6:00 AM" stays)
  const formatTimeTo12Hour = useCallback((timeStr: string): string => {
    if (!timeStr) return '';
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
    if (!match) return timeStr;
    let hour = parseInt(match[1]);
    const minute = match[2];
    const period = match[3]?.toUpperCase();

    // Already in 12-hour format
    if (period) return `${hour}:${minute} ${period}`;

    // Convert 24-hour to 12-hour
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minute} ${ampm}`;
  }, []);

  const isSlotInPast = useCallback((slotTime: string) => {
    const today = new Date();
    if (selectedDate.toDateString() !== today.toDateString()) {
      return false;
    }

    const hour = timeTo24Hour(slotTime);
    const slotDate = new Date();
    slotDate.setHours(hour, 0, 0, 0);

    return slotDate.getTime() < today.getTime();
  }, [selectedDate, timeTo24Hour]);

  const isMultiSportVenue = venue?.sport?.toLowerCase() === 'multi-sport';

  const sportFilteredSlots = useMemo(() => {
    if (!slotsQuery.data) return [];
    let slots = slotsQuery.data;
    if (isMultiSportVenue && selectedSportFilter !== 'All') {
      slots = slots.filter((slot: any) =>
        slot.sport?.toLowerCase() === selectedSportFilter.toLowerCase()
      );
    }
    // Sort by time
    return [...slots].sort((a: any, b: any) => timeTo24Hour(a.start_time) - timeTo24Hour(b.start_time));
  }, [slotsQuery.data, isMultiSportVenue, selectedSportFilter, timeTo24Hour]);

  const availableSportsInSlots = useMemo(() => {
    if (!slotsQuery.data || !isMultiSportVenue) return [];
    const sports = new Set<string>();
    slotsQuery.data.forEach((slot: any) => {
      if (slot.sport) sports.add(slot.sport);
    });
    return Array.from(sports).sort();
  }, [slotsQuery.data, isMultiSportVenue]);

  const availableSlots = useMemo(() => {
    return sportFilteredSlots.filter((slot) => {
      const isPast = isSlotInPast(slot.start_time);
      const isAvailable = slot.is_available && !isPast;
      return showUnavailable || isAvailable;
    });
  }, [sportFilteredSlots, showUnavailable, isSlotInPast]);

  const unavailableCount = useMemo(() => {
    return sportFilteredSlots.filter((slot) => {
      const isPast = isSlotInPast(slot.start_time);
      return !slot.is_available || isPast;
    }).length;
  }, [sportFilteredSlots, isSlotInPast]);

  if (venueQuery.isLoading || slotsQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Loading venue details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!venue) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Venue not found</Text>
      </SafeAreaView>
    );
  }

  const handleSlotSelect = (slotId: string, available: boolean) => {
    if (!available) {
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
      return;
    }

    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSlots((prev) => {
      if (prev.includes(slotId)) {
        return prev.filter((id) => id !== slotId);
      }
      return [...prev, slotId];
    });
  };

  const isFreeVenue = venue ? venue.price === 0 || venue.price === null : false;

  const handleBooking = async () => {
    if (selectedSlots.length === 0) {
      Alert.alert('Select Time', 'Please select at least one time slot to book');
      return;
    }

    if (!isSignedIn) {
      router.push('/auth' as Href);
      return;
    }

    // Free/membership venues → show membership verification
    if (isFreeVenue) {
      setShowMembershipModal(true);
      return;
    }

    setShowPaymentModal(true);
  };

  const handlePayment = async () => {
    if (!cardDetails?.complete) {
      Alert.alert('Card Required', 'Please enter valid card details');
      return;
    }

    if (!cardholderName.trim()) {
      Alert.alert('Name Required', 'Please enter cardholder name');
      return;
    }

    if (!billingZip.trim()) {
      Alert.alert('ZIP Required', 'Please enter billing ZIP code');
      return;
    }

    setIsProcessingPayment(true);
    Keyboard.dismiss();

    try {
      const slots = slotsQuery.data?.filter((s) => selectedSlots.includes(s.id));
      if (!slots || slots.length === 0) {
        throw new Error('No slots selected');
      }

      const totalPrice = venue!.price * selectedSlots.length;

      console.log('[Payment] Creating payment intent via Supabase Edge Function...');

      const { clientSecret, paymentIntentId } = await createPaymentIntent({
        amount: totalPrice,
        currency: 'usd',
        venueId: venue!.id,
        venueName: venue!.name,
        date: toLocalDateString(selectedDate),
        time: slots[0].start_time,
      });

      console.log('[Payment] Confirming payment with Stripe...');

      const { error: confirmError } = await confirmPayment(clientSecret, {
        paymentMethodType: 'Card',
        paymentMethodData: {
          billingDetails: {
            name: cardholderName,
            postalCode: billingZip,
          },
        },
      });

      if (confirmError) {
        console.error('[Payment] Payment confirmation failed:', confirmError);
        throw new Error(confirmError.message || 'Payment failed');
      }

      console.log('[Payment] Payment successful, creating booking...');

      setShowPaymentModal(false);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);

      setTimeout(() => {
        completeBooking(paymentIntentId);
      }, 300);
    } catch (error: any) {
      console.error('[Payment] Payment error:', error);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Payment Failed', error.message || 'Unable to process payment. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleMembershipConfirm = async () => {
    if (!membershipId.trim()) {
      Alert.alert('ID Required', 'Please enter your student or membership ID to continue');
      return;
    }
    setShowMembershipModal(false);
    safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    completeBooking(undefined, membershipId.trim());
  };

  const completeBooking = async (paymentIntentId?: string, membershipIdParam?: string) => {
    const slots = slotsQuery.data?.filter((s) => selectedSlots.includes(s.id));
    if (!slots || slots.length === 0) return;

    setIsBookingLoading(true);
    try {
      const totalPrice = venue!.price * selectedSlots.length;
      const timeRange = slots.length === 1
        ? `${slots[0].start_time} - ${slots[0].end_time || getEndTime(slots[0].start_time)}`
        : `${slots.length} slots: ${slots[0].start_time} - ${slots[slots.length - 1].end_time || getEndTime(slots[slots.length - 1].start_time)}`;

      console.log('[Booking] Creating booking via Supabase Edge Function...');

      const newBooking = await createBooking({
        venue_id: venue!.id,
        venueName: venue!.name,
        sport: venue!.sport,
        date: formatDisplayDate(selectedDate),
        time: timeRange,
        price: totalPrice,
        totalSlots: selectedSlots.length,
        paymentIntentId,
      });

      console.log('[Booking] Booking created, navigating to confirmation...');

      router.replace({
        pathname: '/booking-confirmation' as any,
        params: {
          venueId: venue!.id,
          venueName: venue!.name,
          sport: venue!.sport,
          date: formatDisplayDate(selectedDate),
          time: timeRange,
          price: totalPrice.toString(),
          bookingId: newBooking?.id || Date.now().toString(),
          slotsCount: selectedSlots.length.toString(),
          ...(membershipIdParam ? { membershipId: membershipIdParam } : {}),
        },
      } as Href);
    } catch (error: any) {
      console.error('Error completing booking:', error);
      Alert.alert('Error', error.message || 'Failed to create booking. Please try again.');
    } finally {
      setIsBookingLoading(false);
    }
  };



  const getEndTime = (startTime: string) => {
    // Handle undefined or null startTime
    if (!startTime) return '';

    // Parse the time string (e.g., "6:00 AM" or "14:00")
    const timeMatch = startTime.match(/(\d+):(\d+)\s*(AM|PM)?/);
    if (!timeMatch) return startTime;

    let hour = parseInt(timeMatch[1]);
    const minute = parseInt(timeMatch[2]);
    const period = timeMatch[3];

    // Convert to 24-hour if AM/PM format
    if (period) {
      if (period === 'PM' && hour !== 12) {
        hour += 12;
      } else if (period === 'AM' && hour === 12) {
        hour = 0;
      }
    }

    // Add 1 hour
    let endHour = hour + 1;

    // Convert back to 12-hour format if original had AM/PM
    if (period) {
      const endPeriod = endHour >= 12 ? 'PM' : 'AM';
      const displayHour = endHour > 12 ? endHour - 12 : endHour === 0 ? 12 : endHour;
      return `${displayHour}:${minute.toString().padStart(2, '0')} ${endPeriod}`;
    }

    // Return 24-hour format
    return `${endHour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  };

  const formatDisplayDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }
  };

  const handlePreviousMonth = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
  };

  const handleDateSelect = (date: Date) => {
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedDate(date);
    setSelectedSlots([]);
    setTimeout(() => {
      setShowCalendarModal(false);
    }, 200);
  };

  const isDateDisabled = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isDateSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / Dimensions.get('window').width);
    setActiveImageIndex(index);
  };

  return (
    <View style={styles.container}>
      <Modal
        visible={showCalendarModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCalendarModal(false)}
      >
        <TouchableOpacity
          style={styles.calendarOverlay}
          activeOpacity={1}
          onPress={() => setShowCalendarModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={styles.calendarCard}
          >
            <View style={styles.calendarCardHeader}>
              <TouchableOpacity
                onPress={handlePreviousMonth}
                style={styles.monthNavButton}
              >
                <ChevronLeft color={Colors.light.text} size={20} />
              </TouchableOpacity>
              <Text style={styles.monthYearText}>
                {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Text>
              <TouchableOpacity
                onPress={handleNextMonth}
                style={styles.monthNavButton}
              >
                <ChevronRight color={Colors.light.text} size={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                <View key={index} style={styles.weekDayCell}>
                  <Text style={styles.weekDayText}>{day}</Text>
                </View>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarDays.map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }

                const disabled = isDateDisabled(date);
                const selected = isDateSelected(date);
                const today = isToday(date);

                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.dayCell}
                    onPress={() => !disabled && handleDateSelect(date)}
                    disabled={disabled}
                  >
                    <View
                      style={[
                        styles.dayButton,
                        selected && styles.dayButtonSelected,
                        today && !selected && styles.dayButtonToday,
                        disabled && styles.dayButtonDisabled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          selected && styles.dayTextSelected,
                          today && !selected && styles.dayTextToday,
                          disabled && styles.dayTextDisabled,
                        ]}
                      >
                        {date.getDate()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => !isProcessingPayment && setShowPaymentModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <SafeAreaView style={styles.modalContent} edges={['top', 'bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment Details</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowPaymentModal(false)}
                disabled={isProcessingPayment}
              >
                <X color={Colors.light.text} size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              ref={paymentScrollRef}
              style={styles.modalBody} 
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
              keyboardDismissMode="interactive"
            >
              <View style={styles.paymentSummaryCard}>
                <Text style={styles.summaryTitle}>Booking Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Venue</Text>
                  <Text style={styles.summaryValue}>{venue.name}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Date</Text>
                  <Text style={styles.summaryValue}>{formatDisplayDate(selectedDate)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Selected Slots</Text>
                  <Text style={styles.summaryValue}>{selectedSlots.length} slot{selectedSlots.length !== 1 ? 's' : ''}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Price per slot</Text>
                  <Text style={styles.summaryValue}>${venue.price}</Text>
                </View>
                <View style={[styles.summaryRow, styles.summaryTotal]}>
                  <Text style={styles.summaryTotalLabel}>Total</Text>
                  <Text style={styles.summaryTotalValue}>${venue.price * selectedSlots.length}</Text>
                </View>
              </View>

              {Platform.OS === 'web' ? (
                <View style={styles.webCardNotice}>
                  <Text style={styles.webCardNoticeText}>
                    💳 Card payments are only available on mobile devices.
                  </Text>
                  <Text style={styles.webCardNoticeSubtext}>
                    Please scan the QR code to test payment on your phone.
                  </Text>
                </View>
              ) : (
                <View style={styles.cardFormContainer}>
                  <View style={styles.cardShapeForm}>
                    <BlurView intensity={60} tint="light" style={styles.glassOverlay} />
                    <View style={styles.cardFormContent}>
                      <View style={styles.cardFormHeader}>
                        <View style={styles.cardChipSmall}>
                          <Wifi color="#8B7355" size={12} style={{ transform: [{ rotate: '90deg' }] }} />
                        </View>
                        <CreditCard color="rgba(0,0,0,0.25)" size={24} />
                      </View>

                      <View style={styles.cardNumberSection}>
                        <Text style={styles.cardFormLabel}>CARD NUMBER</Text>
                        <View style={styles.cardInputWrapper}>
                          <CardField
                            postalCodeEnabled={false}
                            placeholders={{
                              number: '4242 4242 4242 4242',
                            }}
                            cardStyle={{
                              backgroundColor: '#FFFFFF',
                              textColor: '#1C1C1E',
                              placeholderColor: '#999999',
                              borderWidth: 0,
                              borderRadius: 0,
                              fontSize: 18,
                              cursorColor: '#007AFF',
                            }}
                            style={styles.cardFieldInCard}
                            onCardChange={(cardDetails) => {
                              setCardDetails(cardDetails);
                            }}
                          />
                        </View>
                      </View>

                      <View style={styles.cardBottomRow}>
                        <View style={styles.cardHolderSection}>
                          <Text style={styles.cardFormLabel}>CARDHOLDER NAME</Text>
                          <TextInput
                            style={styles.cardFormInput}
                            placeholder="Your Name"
                            placeholderTextColor="#999999"
                            value={cardholderName}
                            onChangeText={setCardholderName}
                            autoCapitalize="words"
                            autoCorrect={false}
                          />
                        </View>
                        <View style={styles.cardZipSection}>
                          <Text style={styles.cardFormLabel}>ZIP CODE</Text>
                          <TextInput
                            style={styles.cardFormInput}
                            placeholder="10001"
                            placeholderTextColor="#999999"
                            value={billingZip}
                            onChangeText={(text) => {
                              setBillingZip(text);
                              if (text.length === 5) {
                                Keyboard.dismiss();
                              }
                            }}
                            keyboardType="numeric"
                            maxLength={5}
                            autoCorrect={false}
                          />
                        </View>
                      </View>
                    </View>
                  </View>

                  <View style={styles.securityBadge}>
                    <Shield color={Colors.light.primary} size={16} />
                    <Text style={styles.securityText}>Your payment info is encrypted and secure</Text>
                  </View>
                </View>
              )}

              <View style={styles.paymentFooterInline}>
                <TouchableOpacity
                  style={[styles.payButton, (isProcessingPayment || Platform.OS === 'web') && styles.payButtonDisabled]}
                  onPress={handlePayment}
                  disabled={isProcessingPayment || Platform.OS === 'web'}
                >
                  {isProcessingPayment ? (
                    <View style={styles.payButtonContent}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.payButtonText}>Processing...</Text>
                    </View>
                  ) : (
                    <Text style={styles.payButtonText}>Pay ${venue.price * selectedSlots.length}</Text>
                  )}
                </TouchableOpacity>
                <View style={styles.poweredByStripe}>
                  <Lock color={Colors.light.secondaryText} size={14} />
                  <Text style={styles.poweredByText}>Powered by Stripe</Text>
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Membership Verification Modal */}
      <Modal
        visible={showMembershipModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowMembershipModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <SafeAreaView style={styles.modalContent} edges={['top', 'bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Membership Verification</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowMembershipModal(false)}
              >
                <X color={Colors.light.text} size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.modalScrollContent} keyboardShouldPersistTaps="handled">
              {/* Venue & Slot Summary */}
              <View style={styles.membershipSummaryCard}>
                <Text style={styles.membershipVenueName}>{venue?.name}</Text>
                <View style={styles.membershipDetailRow}>
                  <Calendar color={Colors.light.secondaryText} size={16} />
                  <Text style={styles.membershipDetailText}>
                    {selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </Text>
                </View>
                <View style={styles.membershipDetailRow}>
                  <Clock color={Colors.light.secondaryText} size={16} />
                  <Text style={styles.membershipDetailText}>
                    {selectedSlots.length} {selectedSlots.length === 1 ? 'slot' : 'slots'} selected
                  </Text>
                </View>
                <View style={styles.membershipPriceBadge}>
                  <Text style={styles.membershipPriceText}>Free for OSU students &amp; staff</Text>
                </View>
              </View>

              {/* ID Input */}
              <View style={styles.membershipInputSection}>
                <Text style={styles.membershipInputLabel}>Student / Membership ID</Text>
                <View style={styles.membershipInputContainer}>
                  <User color={Colors.light.secondaryText} size={20} />
                  <TextInput
                    style={styles.membershipInput}
                    placeholder="Enter your ID number"
                    placeholderTextColor="#A0A0A0"
                    value={membershipId}
                    onChangeText={setMembershipId}
                    keyboardType="default"
                    autoCapitalize="characters"
                    returnKeyType="done"
                    onSubmitEditing={handleMembershipConfirm}
                  />
                </View>
              </View>

              {/* Important Notice */}
              <View style={styles.membershipNotice}>
                <Shield color="#FF9500" size={20} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.membershipNoticeTitle}>Facility Entry Reminder</Text>
                  <Text style={styles.membershipNoticeText}>
                    This facility is free for OSU students and staff only. You must scan your physical ID card at the entrance to gain access. Non-members may need to purchase a day pass at the front desk.
                  </Text>
                </View>
              </View>
            </ScrollView>

            {/* Confirm Button */}
            <View style={styles.membershipFooter}>
              <TouchableOpacity
                style={[
                  styles.membershipConfirmButton,
                  !membershipId.trim() && styles.membershipConfirmDisabled,
                ]}
                onPress={handleMembershipConfirm}
                disabled={!membershipId.trim()}
              >
                <CheckCircle color="#FFFFFF" size={20} />
                <Text style={styles.membershipConfirmText}>Confirm Reservation</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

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

              <Text style={styles.authInfoText}>
                Please use the main auth page to sign in or create an account.
              </Text>

              <TouchableOpacity
                style={styles.switchModeButton}
                onPress={() => {
                  setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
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
        <View style={styles.carouselContainer}>
          <FlatList
            ref={carouselRef}
            data={venue.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={styles.carouselImage} />
            )}
          />
          <View style={styles.dotsContainer}>
            {venue.images.map((_: string, index: number) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  activeImageIndex === index && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerMain}>
              <Text style={styles.venueName}>{venue.name}</Text>
              <View style={styles.ratingContainer}>
                <Star color="#FFB800" size={18} fill="#FFB800" />
                <Text style={styles.rating}>{Number(venue.rating).toFixed(1)}</Text>
              </View>
            </View>
            <View style={styles.locationContainer}>
              <MapPin color={Colors.light.secondaryText} size={16} />
              <Text style={styles.locationText}>{venue.location}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceLabel}>Price per hour</Text>
              <Text style={[styles.price, isFreeVenue && { color: Colors.light.primary }]}>
                {isFreeVenue ? 'Free*' : `$${venue.price}`}
              </Text>
            </View>
            {isFreeVenue && (
              <Text style={{ fontSize: 12, color: Colors.light.secondaryText, marginTop: 4 }}>
                *Free for university students &amp; staff with valid ID
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Amenities</Text>
            <View style={styles.amenitiesContainer}>
              {venue.amenities.map((amenity: string, index: number) => (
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
                <Text style={styles.sectionSubtitle}>{formatDisplayDate(selectedDate)}</Text>
              </View>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  setShowCalendarModal(true);
                }}
              >
                <Calendar color={Colors.light.primary} size={18} />
                <Text style={styles.dateButtonText}>Change Date</Text>
              </TouchableOpacity>
            </View>

            {isMultiSportVenue && availableSportsInSlots.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.venueSportFilterRow}
              >
                {['All', ...availableSportsInSlots].map((sport) => (
                  <TouchableOpacity
                    key={sport}
                    style={[
                      styles.venueSportChip,
                      selectedSportFilter === sport && styles.venueSportChipActive,
                    ]}
                    onPress={() => {
                      setSelectedSportFilter(sport);
                      setSelectedSlots([]);
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Text
                      style={[
                        styles.venueSportChipText,
                        selectedSportFilter === sport && styles.venueSportChipTextActive,
                      ]}
                    >
                      {sport}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {unavailableCount > 0 && (
              <TouchableOpacity
                style={styles.showUnavailableButton}
                onPress={() => {
                  setShowUnavailable(!showUnavailable);
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={styles.showUnavailableText}>
                  {showUnavailable ? 'Hide' : 'Show'} unavailable ({unavailableCount})
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.slotsGrid}>
              {availableSlots.map((slot) => {
                const isPast = isSlotInPast(slot.start_time);
                const isAvailable = slot.is_available && !isPast;
                const unavailableReason = isPast ? 'Past' : 'Booked';

                return (
                  <TouchableOpacity
                    key={slot.id}
                    style={[
                      styles.slotChip,
                      !isAvailable && styles.slotChipDisabled,
                      selectedSlots.includes(slot.id) && styles.slotChipSelected,
                    ]}
                    onPress={() => handleSlotSelect(slot.id, isAvailable)}
                    disabled={!isAvailable}
                    activeOpacity={isAvailable ? 0.7 : 1}
                  >
                    <View style={styles.slotContent}>
                      <View style={styles.slotTimeRow}>
                        <Clock
                          color={
                            !isAvailable
                              ? '#C7C7CC'
                              : selectedSlots.includes(slot.id)
                              ? '#FFFFFF'
                              : Colors.light.text
                          }
                          size={16}
                        />
                        <Text
                          style={[
                            styles.slotText,
                            !isAvailable && styles.slotTextDisabled,
                            selectedSlots.includes(slot.id) && styles.slotTextSelected,
                          ]}
                        >
                          {formatTimeTo12Hour(slot.start_time)}
                        </Text>
                      </View>
                      {isMultiSportVenue && (slot as any).sport && selectedSportFilter === 'All' && (
                        <Text style={[
                          styles.slotSportLabel,
                          selectedSlots.includes(slot.id) && styles.slotSportLabelSelected,
                        ]}>
                          {(slot as any).sport}
                        </Text>
                      )}
                      {!isAvailable && (
                        <View style={styles.unavailableBadge}>
                          <Text style={styles.unavailableBadgeText}>{unavailableReason}</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.bottomSpacing} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Text style={styles.footerLabel}>
            {selectedSlots.length > 0 ? `${selectedSlots.length} slot${selectedSlots.length !== 1 ? 's' : ''} selected` : 'Select slots'}
          </Text>
          <Text style={[styles.footerPrice, isFreeVenue && { color: Colors.light.primary }]}>
            {isFreeVenue ? 'Free w/ ID' : `$${venue.price * selectedSlots.length}`}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.bookButton,
            (selectedSlots.length === 0 || isBookingLoading) && styles.bookButtonDisabled,
          ]}
          onPress={handleBooking}
          disabled={selectedSlots.length === 0 || isBookingLoading}
        >
          {isBookingLoading ? (
            <View style={styles.bookButtonContent}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.bookButtonText}>Completing...</Text>
            </View>
          ) : (
            <View style={styles.bookButtonContent}>
              <CheckCircle color="#FFFFFF" size={20} />
              <Text style={styles.bookButtonText}>{isFreeVenue ? 'Reserve Now' : 'Book Now'}</Text>
            </View>
          )}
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
  carouselContainer: {
    height: 280,
    position: 'relative',
  },
  carouselImage: {
    width: Dimensions.get('window').width,
    height: 280,
    backgroundColor: '#E5E5EA',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  dotActive: {
    width: 20,
    backgroundColor: '#FFFFFF',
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.border,
    minWidth: 100,
  },
  slotChipDisabled: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
  },
  slotChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  slotContent: {
    alignItems: 'center',
    gap: 6,
  },
  slotTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  slotTextDisabled: {
    color: '#AEAEB2',
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
  },
  slotTextSelected: {
    color: '#FFFFFF',
  },
  unavailableBadge: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  unavailableBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.light.card,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: 16,
    opacity: 0.95,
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
  bookButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 18,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    marginTop: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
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
  modalScrollContent: {
    paddingBottom: 150,
    flexGrow: 1,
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
  authInfoText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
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
  calendarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  calendarCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  monthNavButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
    borderRadius: 10,
  },
  monthYearText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
    textAlign: 'center',
  },
  weekDaysRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  weekDayText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.light.secondaryText,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 2,
  },
  dayButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  dayButtonSelected: {
    backgroundColor: Colors.light.primary,
  },
  dayButtonToday: {
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  dayButtonDisabled: {
    opacity: 0.3,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextToday: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
  dayTextDisabled: {
    color: Colors.light.secondaryText,
  },
  paymentSummaryCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  summaryTotal: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginBottom: 0,
  },
  summaryTotalLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
  },
  summaryTotalValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  cardFormContainer: {
    marginBottom: 8,
  },
  cardShapeForm: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 20,
    marginBottom: 16,
    aspectRatio: 1.586,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  cardFormContent: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  cardFormHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardChipSmall: {
    width: 45,
    height: 32,
    backgroundColor: '#D4AF37',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardNumberSection: {
    marginTop: 8,
  },
  cardFormLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(0, 0, 0, 0.4)',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  cardInputWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  cardFieldInCard: {
    width: '100%',
    height: 40,
    backgroundColor: '#FFFFFF',
  },
  cardBottomRow: {
    flexDirection: 'row',
    gap: 20,
  },
  cardHolderSection: {
    flex: 1,
  },
  cardZipSection: {
    width: 100,
  },
  cardFormInput: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1C1C1E',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.light.primary + '10',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  securityText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.light.primary,
  },
  paymentFooterInline: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  payButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  payButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  poweredByStripe: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  poweredByText: {
    fontSize: 12,
    color: Colors.light.secondaryText,
  },

  webCardNotice: {
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  webCardNoticeText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  webCardNoticeSubtext: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    textAlign: 'center',
  },

  showUnavailableButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 16,
  },
  showUnavailableText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  venueSportFilterRow: {
    paddingBottom: 14,
    gap: 8,
  },
  venueSportChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  venueSportChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  venueSportChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueSportChipTextActive: {
    color: '#FFFFFF',
  },
  slotSportLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.light.primary,
    marginTop: 2,
  },
  slotSportLabelSelected: {
    color: '#FFFFFF',
  },

  // ── Membership modal ──
  membershipSummaryCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  membershipVenueName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 12,
  },
  membershipDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  membershipDetailText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  membershipPriceBadge: {
    marginTop: 12,
    backgroundColor: '#E8F9F3',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  membershipPriceText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },
  membershipInputSection: {
    marginBottom: 20,
  },
  membershipInputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
  },
  membershipInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 10,
  },
  membershipInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.light.text,
  },
  membershipNotice: {
    flexDirection: 'row',
    backgroundColor: '#FFF8EC',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFE0A3',
  },
  membershipNoticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B8860B',
    marginBottom: 4,
  },
  membershipNoticeText: {
    fontSize: 13,
    color: '#8B6914',
    lineHeight: 18,
  },
  membershipFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  membershipConfirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    paddingVertical: 16,
    gap: 8,
  },
  membershipConfirmDisabled: {
    opacity: 0.5,
  },
  membershipConfirmText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },

});
