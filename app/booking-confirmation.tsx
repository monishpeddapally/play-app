import { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router, Href } from 'expo-router';
import {
  CheckCircle,
  MapPin,
  Calendar,
  Clock,
  CreditCard,
  Star,
  ArrowRight,
  Home,
  Navigation,
  Users,
  Award,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { venues } from '@/mocks/venues';

const { width } = Dimensions.get('window');

export default function BookingConfirmationScreen() {
  const params = useLocalSearchParams<{
    venueId: string;
    venueName: string;
    sport: string;
    date: string;
    time: string;
    price: string;
    bookingId: string;
    slotsCount: string;
  }>();

  const venue = venues.find((v) => v.id === params.venueId);

  const rawSlotsCount = Array.isArray(params.slotsCount) 
    ? params.slotsCount[0] 
    : params.slotsCount;
  
  const slotsCount = rawSlotsCount && !isNaN(Number(rawSlotsCount)) 
    ? parseInt(rawSlotsCount, 10) 
    : 1;
  
  const totalPrice = parseFloat(params.price || '0');
  const pricePerHour = totalPrice / Math.max(1, slotsCount);

  console.log('Booking confirmation params:', {
    rawSlotsCount,
    rawType: typeof params.slotsCount,
    isArray: Array.isArray(params.slotsCount),
    parsedSlotsCount: slotsCount,
    price: params.price,
    totalPrice,
    pricePerHour,
    time: params.time,
    allParams: JSON.stringify(params),
  });

  const checkmarkScale = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Animated.sequence([
      Animated.spring(checkmarkScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [checkmarkScale, fadeAnim, slideAnim]);

  const handleViewBookings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/(tabs)/bookings' as Href);
  };

  const handleGoHome = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/(tabs)' as Href);
  };

  const handleGetDirections = () => {
    if (!venue) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const address = encodeURIComponent(venue.location);
    const url = Platform.select({
      ios: `maps://app?daddr=${address}`,
      android: `google.navigation:q=${address}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${address}`,
    });
    
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${address}`);
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.successHeader}>
        <Animated.View
          style={[
            styles.checkmarkContainer,
            { transform: [{ scale: checkmarkScale }] },
          ]}
        >
          <View style={styles.checkmarkInner}>
            <CheckCircle color="#FFFFFF" size={48} strokeWidth={2.5} />
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.headerTextContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.successSubtitle}>
            Your court has been reserved successfully
          </Text>
        </Animated.View>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View
          style={styles.bookingCard}
        >
          <View style={styles.bookingCardHeader}>
            <Text style={styles.bookingCardTitle}>Booking Details</Text>
            <View style={styles.bookingIdBadge}>
              <Text style={styles.bookingIdText}>
                #{params.bookingId?.slice(-6).toUpperCase() || 'XXXXXX'}
              </Text>
            </View>
          </View>

          {venue && (
            <View style={styles.venueImageContainer}>
              <Image
                source={{ uri: venue.images[0] }}
                style={styles.venueImage}
              />
              <View style={styles.venueImageOverlay}>
                <View style={styles.ratingBadge}>
                  <Star color="#FFB800" size={14} fill="#FFB800" />
                  <Text style={styles.ratingText}>{venue.rating}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.venueInfo}>
            <Text style={styles.venueName}>{params.venueName}</Text>
            <View style={styles.sportBadge}>
              <Text style={styles.sportText}>{params.sport}</Text>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <View style={[styles.detailItem, styles.detailItemFull]}>
              <View style={styles.detailIconContainer}>
                <Calendar color={Colors.light.primary} size={20} />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{params.date}</Text>
              </View>
            </View>

            <View style={[styles.detailItem, styles.detailItemFull]}>
              <View style={styles.detailIconContainer}>
                <Clock color={Colors.light.primary} size={20} />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Time</Text>
                <Text style={styles.detailValue}>{params.time}</Text>
              </View>
            </View>

            {venue && (
              <View style={[styles.detailItem, styles.detailItemFull]}>
                <View style={styles.detailIconContainer}>
                  <MapPin color={Colors.light.primary} size={20} />
                </View>
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Location</Text>
                  <Text style={styles.detailValue}>{venue.location}</Text>
                </View>
              </View>
            )}
          </View>

          {venue && (
            <TouchableOpacity style={styles.directionsButton} onPress={handleGetDirections}>
              <Navigation color="#FFFFFF" size={18} />
              <Text style={styles.directionsButtonText}>Get Directions</Text>
            </TouchableOpacity>
          )}

          <View style={styles.paymentSection}>
            <View style={styles.paymentHeader}>
              <CreditCard color={Colors.light.secondaryText} size={18} />
              <Text style={styles.paymentHeaderText}>Payment Summary</Text>
            </View>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>Price per hour</Text>
              <Text style={styles.paymentValue}>${pricePerHour.toFixed(2)}/hr</Text>
            </View>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>Hours booked</Text>
              <Text style={styles.paymentValue}>
                {slotsCount} {slotsCount === 1 ? 'hour' : 'hours'}
              </Text>
            </View>
            <View style={styles.paymentDivider} />
            <View style={styles.paymentRowTotal}>
              <Text style={styles.paymentTotalLabel}>Total Paid</Text>
              <Text style={styles.paymentTotalValue}>${params.price}</Text>
            </View>
          </View>
        </View>

        {venue && venue.amenities.length > 0 && (
          <View
            style={styles.amenitiesCard}
          >
            <Text style={styles.amenitiesTitle}>Available Amenities</Text>
            <View style={styles.amenitiesGrid}>
              {venue.amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityItem}>
                  <CheckCircle color={Colors.light.primary} size={16} />
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.exclusiveAccessCard}>
          <View style={styles.exclusiveAccessHeader}>
            <View style={styles.exclusiveAccessIconContainer}>
              <Users color="#FFFFFF" size={24} strokeWidth={2.5} />
            </View>
            <View style={styles.exclusiveAccessTextContainer}>
              <Text style={styles.exclusiveAccessTitle}>Full Court - Just For You</Text>
              <Text style={styles.exclusiveAccessSubtitle}>Private & exclusive access</Text>
            </View>
          </View>
          <View style={styles.exclusiveAccessFeatures}>
            <View style={styles.exclusiveFeatureItem}>
              <Award color={Colors.light.primary} size={18} />
              <Text style={styles.exclusiveFeatureText}>No sharing with other groups</Text>
            </View>
            <View style={styles.exclusiveFeatureItem}>
              <CheckCircle color={Colors.light.primary} size={18} />
              <Text style={styles.exclusiveFeatureText}>Complete privacy for your session</Text>
            </View>
            <View style={styles.exclusiveFeatureItem}>
              <CheckCircle color={Colors.light.primary} size={18} />
              <Text style={styles.exclusiveFeatureText}>Use the entire space as you wish</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Important Information</Text>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              Please arrive 10 minutes before your scheduled time
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              Bring your own equipment or rent on-site
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              Cancellation is free up to 24 hours before
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <View style={styles.footerButtons}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleGoHome}
          >
            <Home color={Colors.light.primary} size={20} />
            <Text style={styles.secondaryButtonText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleViewBookings}
          >
            <Text style={styles.primaryButtonText}>View My Bookings</Text>
            <ArrowRight color="#FFFFFF" size={20} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  successHeader: {
    backgroundColor: Colors.light.primary,
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  checkmarkContainer: {
    marginBottom: 20,
  },
  checkmarkInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    marginTop: -20,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  bookingCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  bookingCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  bookingCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  bookingIdBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bookingIdText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.light.secondaryText,
    letterSpacing: 0.5,
  },
  venueImageContainer: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
  },
  venueImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#E5E5EA',
  },
  venueImageOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  venueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  venueName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
  },
  sportBadge: {
    backgroundColor: Colors.light.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  sportText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 14,
    borderRadius: 12,
    width: (width - 72) / 2,
    gap: 12,
  },
  detailItemFull: {
    width: '100%',
  },
  detailIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.light.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  paymentSection: {
    backgroundColor: Colors.light.background,
    borderRadius: 14,
    padding: 16,
  },
  paymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  paymentHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentLabel: {
    fontSize: 14,
    color: Colors.light.text,
  },
  paymentValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  paymentDivider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginBottom: 12,
  },
  paymentRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  paymentTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  directionsButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  amenitiesCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  amenitiesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 14,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  amenityText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.light.text,
  },
  exclusiveAccessCard: {
    backgroundColor: Colors.light.primary,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  exclusiveAccessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 14,
  },
  exclusiveAccessIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exclusiveAccessTextContainer: {
    flex: 1,
  },
  exclusiveAccessTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  exclusiveAccessSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  exclusiveAccessFeatures: {
    gap: 12,
  },
  exclusiveFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
  },
  exclusiveFeatureText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  infoCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 14,
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  infoBullet: {
    fontSize: 14,
    color: Colors.light.primary,
    marginRight: 10,
    fontWeight: '700',
  },
  infoText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    flex: 1,
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 20,
  },
  footer: {
    backgroundColor: Colors.light.card,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
