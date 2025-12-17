import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Clock, CheckCircle, XCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useBookings } from '@/providers/BookingsProvider';
import { usePayment } from '@/providers/PaymentProvider';

export default function BookingsScreen() {
  const [selectedTab, setSelectedTab] = useState<'upcoming' | 'past'>('upcoming');
  const { bookings, cancelBooking, updateBookingRefund } = useBookings();
  const { refundPayment, isLoading: isRefundLoading } = usePayment();

  const filteredBookings = bookings.filter((booking) =>
    selectedTab === 'upcoming'
      ? booking.status === 'upcoming'
      : booking.status === 'completed' || booking.status === 'cancelled'
  );

  const handleCancelBooking = (bookingId: string, captureId?: string, price?: number) => {
    const booking = bookings.find(b => b.id === bookingId);
    const hasPayment = booking && booking.paymentIntentId && booking.paymentStatus === 'succeeded';

    Alert.alert(
      'Cancel Booking',
      hasPayment
        ? 'Are you sure you want to cancel this booking? Your payment will be refunded.'
        : 'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBooking(bookingId);

              if (hasPayment && captureId && price) {
                try {
                  const refundResult = await refundPayment(
                    captureId,
                    price,
                    'Booking cancellation'
                  );
                  await updateBookingRefund(
                    bookingId,
                    refundResult.refundId || '',
                    refundResult.amount || price
                  );
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Alert.alert(
                    'Cancelled & Refunded',
                    `Your booking has been cancelled and ${(refundResult.amount || price).toFixed(2)} will be refunded to your PayPal account.`
                  );
                } catch (refundError) {
                  console.error('Refund error:', refundError);
                  Alert.alert(
                    'Booking Cancelled',
                    'Your booking has been cancelled, but there was an issue processing the refund. Please contact support.'
                  );
                }
              } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert('Cancelled', 'Your booking has been cancelled');
              }
            } catch {
              Alert.alert('Error', 'Failed to cancel booking');
            }
          },
        },
      ]
    );
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'upcoming':
        return {
          icon: CheckCircle,
          color: Colors.light.primary,
          bg: '#E8F9F3',
          label: 'Confirmed',
        };
      case 'completed':
        return {
          icon: CheckCircle,
          color: '#34C759',
          bg: '#E8F5E9',
          label: 'Completed',
        };
      case 'cancelled':
        return {
          icon: XCircle,
          color: '#FF3B30',
          bg: '#FFEBEE',
          label: 'Cancelled',
        };
      default:
        return {
          icon: CheckCircle,
          color: Colors.light.secondaryText,
          bg: Colors.light.background,
          label: 'Unknown',
        };
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>Manage your venue bookings</Text>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'upcoming' && styles.tabActive,
          ]}
          onPress={() => setSelectedTab('upcoming')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'upcoming' && styles.tabTextActive,
            ]}
          >
            Upcoming
          </Text>
          {selectedTab === 'upcoming' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'past' && styles.tabActive,
          ]}
          onPress={() => setSelectedTab('past')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'past' && styles.tabTextActive,
            ]}
          >
            Past
          </Text>
          {selectedTab === 'past' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Calendar color={Colors.light.secondaryText} size={64} />
            <Text style={styles.emptyTitle}>No {selectedTab} bookings</Text>
            <Text style={styles.emptySubtitle}>
              {selectedTab === 'upcoming'
                ? 'Book a venue to get started'
                : 'Your past bookings will appear here'}
            </Text>
          </View>
        ) : (
          filteredBookings.map((booking) => {
            const statusConfig = getStatusConfig(booking.status);
            const StatusIcon = statusConfig.icon;

            return (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.sportIconContainer}>
                    <Text style={styles.sportIcon}>
                      {booking.sport === 'Badminton'
                        ? '🏸'
                        : booking.sport === 'Football'
                        ? '⚽'
                        : booking.sport === 'Tennis'
                        ? '🎾'
                        : booking.sport === 'Basketball'
                        ? '🏀'
                        : '🏏'}
                    </Text>
                  </View>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.venueName}>{booking.venueName}</Text>
                    <Text style={styles.sportName}>{booking.sport}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusConfig.bg },
                    ]}
                  >
                    <StatusIcon color={statusConfig.color} size={14} />
                    <Text
                      style={[
                        styles.statusText,
                        { color: statusConfig.color },
                      ]}
                    >
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailsContainer}>
                  <View style={styles.detailRow}>
                    <Calendar color={Colors.light.secondaryText} size={18} />
                    <Text style={styles.detailText}>{booking.date}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Clock color={Colors.light.secondaryText} size={18} />
                    <Text style={styles.detailText}>{booking.time}</Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.price}>${booking.price}</Text>
                    {booking.paymentStatus === 'refunded' && booking.refundAmount && (
                      <Text style={styles.refundedText}>Refunded: ${booking.refundAmount.toFixed(2)}</Text>
                    )}
                  </View>
                  {booking.status === 'upcoming' && (
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={[styles.outlineButton, isRefundLoading && styles.buttonDisabled]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          handleCancelBooking(booking.id, booking.paymentIntentId, booking.price);
                        }}
                        disabled={isRefundLoading}
                      >
                        <Text style={styles.outlineButtonText}>
                          {isRefundLoading ? 'Processing...' : 'Cancel'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          const paymentInfo = booking.paymentStatus === 'succeeded'
                            ? `\n\nPayment: ${booking.price} (Paid)`
                            : '';
                          Alert.alert('Booking Details', `Venue: ${booking.venueName}\nDate: ${booking.date}\nTime: ${booking.time}\nPrice: ${booking.price}${paymentInfo}`);
                        }}
                      >
                        <Text style={styles.primaryButtonText}>View Details</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 17,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  tab: {
    paddingVertical: 12,
    marginRight: 32,
    position: 'relative',
  },
  tabActive: {},
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  tabTextActive: {
    color: Colors.light.text,
  },
  tabIndicator: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.light.primary,
    borderRadius: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    marginTop: 8,
    textAlign: 'center',
  },
  bookingCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sportIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sportIcon: {
    fontSize: 24,
  },
  cardHeaderText: {
    marginLeft: 12,
    flex: 1,
  },
  venueName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  sportName: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginBottom: 16,
  },
  detailsContainer: {
    gap: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  outlineButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
  },
  outlineButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  primaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.primary,
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomSpacing: {
    height: 120,
  },
  refundedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#34C759',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
