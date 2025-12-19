import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Clock, CheckCircle, XCircle, DollarSign, AlertCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import Colors from '@/constants/colors';
import { useBookings } from '@/providers/BookingsProvider';
import { venues } from '@/mocks/venues';

export default function BookingsScreen() {
  const [selectedTab, setSelectedTab] = useState<'upcoming' | 'past'>('upcoming');
  const { bookings, cancelBookingWithRefund } = useBookings();

  const isPastBooking = (date: string, time: string): boolean => {
    try {
      let bookingDate = new Date();
      
      if (date.includes('/')) {
        const [day, month, year] = date.split('/');
        bookingDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day)
        );
      } else if (date.toLowerCase().includes('today')) {
        bookingDate = new Date();
      } else if (date.toLowerCase().includes('tomorrow')) {
        bookingDate = new Date();
        bookingDate.setDate(bookingDate.getDate() + 1);
      } else {
        const monthMap: { [key: string]: number } = {
          jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
          jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
        };
        
        const parts = date.split(',').map(p => p.trim());
        if (parts.length >= 2) {
          const datePart = parts[1];
          const [monthStr, dayStr] = datePart.split(' ');
          const month = monthMap[monthStr.toLowerCase().substring(0, 3)];
          const day = parseInt(dayStr);
          const year = new Date().getFullYear();
          
          bookingDate = new Date(year, month, day);
        }
      }
      
      let timeStr = time;
      if (time.includes('slots:')) {
        timeStr = time.split('slots:')[1].trim();
      }
      
      const timeRange = timeStr.split('-').map(t => t.trim());
      const endTime = timeRange.length > 1 ? timeRange[1] : timeRange[0];
      const timeMatch = endTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      
      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const meridiem = timeMatch[3].toUpperCase();
        
        if (meridiem === 'PM' && hours !== 12) {
          hours += 12;
        } else if (meridiem === 'AM' && hours === 12) {
          hours = 0;
        }
        
        bookingDate.setHours(hours, minutes, 0, 0);
      }
      
      const now = new Date();
      return bookingDate.getTime() < now.getTime();
    } catch (error) {
      console.error('Error checking if booking is past:', error);
      return false;
    }
  };

  const getBookingDateTime = (date: string, time: string): Date => {
    try {
      let bookingDate = new Date();
      
      if (date.includes('/')) {
        const [day, month, year] = date.split('/');
        bookingDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day)
        );
      } else if (date.toLowerCase().includes('today')) {
        bookingDate = new Date();
      } else if (date.toLowerCase().includes('tomorrow')) {
        bookingDate = new Date();
        bookingDate.setDate(bookingDate.getDate() + 1);
      } else {
        const monthMap: { [key: string]: number } = {
          jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
          jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
        };
        
        const parts = date.split(',').map(p => p.trim());
        if (parts.length >= 2) {
          const datePart = parts[1];
          const [monthStr, dayStr] = datePart.split(' ');
          const month = monthMap[monthStr.toLowerCase().substring(0, 3)];
          const day = parseInt(dayStr);
          const year = new Date().getFullYear();
          
          bookingDate = new Date(year, month, day);
        }
      }
      
      let timeStr = time;
      if (time.includes('slots:')) {
        timeStr = time.split('slots:')[1].trim();
      }
      
      const [startTime] = timeStr.split('-').map(t => t.trim());
      const timeMatch = startTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      
      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const meridiem = timeMatch[3].toUpperCase();
        
        if (meridiem === 'PM' && hours !== 12) {
          hours += 12;
        } else if (meridiem === 'AM' && hours === 12) {
          hours = 0;
        }
        
        bookingDate.setHours(hours, minutes, 0, 0);
      }
      
      return bookingDate;
    } catch (error) {
      console.error('Error parsing booking date/time:', error);
      return new Date();
    }
  };

  const filteredBookings = bookings
    .filter((booking) => {
      const isUpcoming = booking.status === 'upcoming' && !isPastBooking(booking.date, booking.time);
      const isPast = booking.status === 'cancelled' || 
                     booking.status === 'completed' || 
                     (booking.status === 'upcoming' && isPastBooking(booking.date, booking.time));
      
      return selectedTab === 'upcoming' ? isUpcoming : isPast;
    })
    .sort((a, b) => {
      const dateA = getBookingDateTime(a.date, a.time);
      const dateB = getBookingDateTime(b.date, b.time);
      
      if (selectedTab === 'past') {
        return dateB.getTime() - dateA.getTime();
      } else {
        return dateA.getTime() - dateB.getTime();
      }
    });

  const isWithin24Hours = (date: string, time: string): boolean => {
    try {
      console.log('Checking if within 24 hours for date:', date, 'time:', time);
      
      let bookingDate = new Date();
      
      if (date.includes('/')) {
        const [day, month, year] = date.split('/');
        bookingDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day)
        );
      } else if (date.toLowerCase().includes('today')) {
        bookingDate = new Date();
      } else if (date.toLowerCase().includes('tomorrow')) {
        bookingDate = new Date();
        bookingDate.setDate(bookingDate.getDate() + 1);
      } else {
        const monthMap: { [key: string]: number } = {
          jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
          jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
        };
        
        const parts = date.split(',').map(p => p.trim());
        if (parts.length >= 2) {
          const datePart = parts[1];
          const [monthStr, dayStr] = datePart.split(' ');
          const month = monthMap[monthStr.toLowerCase().substring(0, 3)];
          const day = parseInt(dayStr);
          const year = new Date().getFullYear();
          
          bookingDate = new Date(year, month, day);
        }
      }
      
      let timeStr = time;
      if (time.includes('slots:')) {
        timeStr = time.split('slots:')[1].trim();
      }
      
      const [startTime] = timeStr.split('-').map(t => t.trim());
      const timeMatch = startTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      
      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const meridiem = timeMatch[3].toUpperCase();
        
        if (meridiem === 'PM' && hours !== 12) {
          hours += 12;
        } else if (meridiem === 'AM' && hours === 12) {
          hours = 0;
        }
        
        bookingDate.setHours(hours, minutes, 0, 0);
      }
      
      const now = new Date();
      const hoursUntilBooking = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      console.log('Booking date:', bookingDate.toISOString());
      console.log('Current date:', now.toISOString());
      console.log('Hours until booking:', hoursUntilBooking);
      console.log('Is within 24 hours?', hoursUntilBooking < 24 && hoursUntilBooking > 0);
      
      return hoursUntilBooking < 24 && hoursUntilBooking > 0;
    } catch (error) {
      console.error('Error calculating time difference:', error);
      console.error('Date string:', date, 'Time string:', time);
      return true;
    }
  };

  const handleCancelBooking = (bookingId: string, hasPayment: boolean) => {
    const booking = bookings.find((b) => b.id === bookingId);
    const isRefunded = booking?.paymentStatus === 'refunded';

    if (isRefunded) {
      Alert.alert('Already Refunded', 'This booking has already been refunded');
      return;
    }

    if (booking && isWithin24Hours(booking.date, booking.time)) {
      Alert.alert(
        'Cannot Cancel',
        'Bookings cannot be cancelled within 24 hours of the start time. Please contact support or the venue for assistance.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Contact Support',
            onPress: () => {
              Linking.openURL('mailto:support@venuerental.com?subject=Booking Cancellation Request&body=Booking ID: ' + bookingId);
            },
          },
          {
            text: 'Contact Venue',
            onPress: () => {
              if (booking.venueId) {
                const venue = venues.find(v => v.id === booking.venueId);
                if (venue?.phone) {
                  Linking.openURL('tel:' + venue.phone);
                } else {
                  Alert.alert('No Contact', 'Venue contact information not available');
                }
              }
            },
          },
        ]
      );
      return;
    }

    const message = hasPayment
      ? 'Your booking will be cancelled and a full refund will be processed to your payment method.'
      : 'Are you sure you want to cancel this booking?';

    Alert.alert(
      'Cancel Booking',
      message,
      [
        { text: 'No', style: 'cancel' },
        {
          text: hasPayment ? 'Cancel & Refund' : 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBookingWithRefund.mutateAsync(bookingId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              
              const successMessage = hasPayment
                ? 'Your booking has been cancelled and refund is being processed'
                : 'Your booking has been cancelled';
              
              Alert.alert('Success', successMessage);
            } catch (error: any) {
              console.error('Cancel error:', error);
              Alert.alert('Error', error.message || 'Failed to cancel booking');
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
            const cannotCancel = isWithin24Hours(booking.date, booking.time);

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

                {cannotCancel && booking.status === 'upcoming' && (
                  <View style={styles.warningBanner}>
                    <AlertCircle color="#FF9500" size={16} />
                    <Text style={styles.warningText}>
                      Cannot cancel within 24 hours of start time
                    </Text>
                  </View>
                )}

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.price}>${booking.price}</Text>
                    {booking.paymentStatus === 'refunded' && booking.refundAmount && (
                      <View style={styles.refundBadge}>
                        <DollarSign color="#34C759" size={12} />
                        <Text style={styles.refundText}>
                          ${booking.refundAmount.toFixed(2)} refunded
                        </Text>
                      </View>
                    )}
                  </View>
                  {booking.status === 'upcoming' && (
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={[
                          styles.outlineButton,
                          (cancelBookingWithRefund.isPending || cannotCancel) && styles.buttonDisabled,
                        ]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          handleCancelBooking(
                            booking.id,
                            !!booking.paymentIntentId
                          );
                        }}
                        disabled={cancelBookingWithRefund.isPending || cannotCancel}
                      >
                        {cancelBookingWithRefund.isPending ? (
                          <ActivityIndicator size="small" color={Colors.light.text} />
                        ) : (
                          <Text style={[
                            styles.outlineButtonText,
                            cannotCancel && styles.disabledText,
                          ]}>Cancel</Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          router.push({
                            pathname: '/booking-confirmation',
                            params: {
                              bookingId: booking.id,
                              venueId: booking.venueId || '',
                              venueName: booking.venueName,
                              sport: booking.sport,
                              date: booking.date,
                              time: booking.time,
                              price: booking.price.toString(),
                              slotsCount: (booking.totalSlots || 1).toString(),
                            },
                          });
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
  refundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  refundText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34C759',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    marginBottom: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#D97706',
    lineHeight: 16,
  },
  disabledText: {
    opacity: 0.5,
  },
});
