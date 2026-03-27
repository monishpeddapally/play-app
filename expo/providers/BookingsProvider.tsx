import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Booking } from '@/types';
import { useUser } from './UserProvider';
import { useMutation } from '@tanstack/react-query';
import { createRefund } from '@/lib/supabase-functions';
import { supabase } from '@/lib/supabase-client';
import { KARMA_ACTIONS } from '@/constants/karma';

async function awardBookingKarma(userId: string, bookingId: string) {
  try {
    const points = KARMA_ACTIONS.BOOKING_COMPLETED;

    await supabase.from('karma_points').insert({
      user_id: userId,
      points,
      action: 'BOOKING_COMPLETED',
      reference_id: bookingId,
      reference_type: 'booking',
      created_at: new Date().toISOString(),
    });

    const { data: existing } = await supabase
      .from('karma_summary')
      .select('total_points, bookings_made')
      .eq('user_id', userId)
      .maybeSingle();

    const newTotal = (existing?.total_points || 0) + points;
    let badge = 'rookie';
    if (newTotal >= 5000) badge = 'mvp';
    else if (newTotal >= 1500) badge = 'legend';
    else if (newTotal >= 500) badge = 'champion';
    else if (newTotal >= 200) badge = 'player';

    await supabase.from('karma_summary').upsert({
      user_id: userId,
      total_points: newTotal,
      current_badge: badge,
      bookings_made: (existing?.bookings_made || 0) + 1,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

    console.log(`[Karma] Awarded ${points} pts for booking ${bookingId}`);
  } catch (error) {
    console.error('[Karma] Failed to award booking karma:', error);
  }
}

export const [BookingsProvider, useBookings] = createContextHook(() => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isSignedIn } = useUser();

  useEffect(() => {
    if (isSignedIn && user) {
      loadBookings(user.id);
    } else {
      console.log('BookingsProvider: No user, clearing bookings');
      setBookings([]);
      setIsLoading(false);
    }
  }, [isSignedIn, user]);

  const isBookingElapsed = (booking: Booking): boolean => {
    try {
      const now = new Date();
      // Parse the date (handle ISO "2026-01-02" format)
      const bookingDate = new Date(booking.date + 'T23:59:59');

      // If the time includes an end time like "6:00 AM - 7:00 AM", use the end time
      let endTimeStr = booking.time;
      if (booking.time.includes('-')) {
        endTimeStr = booking.time.split('-').pop()?.trim() || booking.time;
      }

      const timeMatch = endTimeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const meridiem = timeMatch[3].toUpperCase();
        if (meridiem === 'PM' && hours !== 12) hours += 12;
        if (meridiem === 'AM' && hours === 12) hours = 0;
        bookingDate.setHours(hours, minutes, 0, 0);
      }

      return now > bookingDate;
    } catch {
      return false;
    }
  };

  const loadBookings = async (userId: string) => {
    try {
      console.log('BookingsProvider: Loading bookings for user:', userId);
      const stored = await AsyncStorage.getItem(`bookings_${userId}`);
      let loadedBookings: Booking[] = stored ? JSON.parse(stored) : [];

      // Auto-complete elapsed bookings
      let hasChanges = false;
      loadedBookings = loadedBookings.map((booking) => {
        if (booking.status === 'upcoming' && isBookingElapsed(booking)) {
          hasChanges = true;
          return { ...booking, status: 'completed' as const };
        }
        return booking;
      });

      // Save back if any bookings were auto-completed
      if (hasChanges) {
        await AsyncStorage.setItem(`bookings_${userId}`, JSON.stringify(loadedBookings));
      }

      console.log('BookingsProvider: Loaded bookings:', loadedBookings.length);
      setBookings(loadedBookings);
    } catch (error) {
      console.error('Error loading bookings:', error);
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const saveBookings = async (newBookings: Booking[]) => {
    if (!user) return;
    try {
      await AsyncStorage.setItem(`bookings_${user.id}`, JSON.stringify(newBookings));
      setBookings(newBookings);
    } catch (error) {
      console.error('Error saving bookings:', error);
    }
  };

  const addBooking = async (booking: Omit<Booking, 'id' | 'status' | 'userId'>) => {
    try {
      if (!user) {
        throw new Error('User must be authenticated');
      }

      console.log('BookingsProvider: Booking data received:', booking);

      const newBooking: Booking = {
        ...booking,
        id: booking.paymentIntentId || Date.now().toString(),
        userId: user.id,
        status: 'upcoming' as const,
        paymentStatus: 'succeeded',
      };

      const updatedBookings = [...bookings, newBooking];
      await saveBookings(updatedBookings);

      // Award karma points for booking
      if (user.id) {
        awardBookingKarma(user.id, newBooking.id);
      }

      return newBooking;
    } catch (error) {
      console.error('Error adding booking:', error);
      throw error;
    }
  };

  const updateBookingPayment = async (
    bookingId: string,
    paymentIntentId: string,
    paymentStatus: 'pending' | 'succeeded' | 'failed' | 'refunded'
  ) => {
    try {
      const updatedBookings = bookings.map((booking) =>
        booking.id === bookingId
          ? { ...booking, paymentIntentId, paymentStatus }
          : booking
      );
      await saveBookings(updatedBookings);
    } catch (error) {
      console.error('Error updating booking payment:', error);
      throw error;
    }
  };

  const updateBookingRefund = async (
    bookingId: string,
    refundId: string,
    refundAmount: number
  ) => {
    try {
      const updatedBookings = bookings.map((booking) =>
        booking.id === bookingId
          ? { 
              ...booking, 
              refundId, 
              refundAmount,
              paymentStatus: 'refunded' as const,
            }
          : booking
      );
      await saveBookings(updatedBookings);
    } catch (error) {
      console.error('Error updating booking refund:', error);
      throw error;
    }
  };

  const cancelBooking = async (bookingId: string) => {
    try {
      const updatedBookings = bookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: 'cancelled' as const } : booking
      );
      await saveBookings(updatedBookings);
    } catch (error) {
      console.error('Error cancelling booking:', error);
      throw error;
    }
  };

  const cancelBookingWithRefund = useMutation({
    mutationFn: async (bookingId: string) => {
      console.log('Cancelling booking with refund:', bookingId);
      const booking = bookings.find((b) => b.id === bookingId);
      
      if (!booking) {
        throw new Error('Booking not found');
      }

      if (!booking.paymentIntentId) {
        await cancelBooking(bookingId);
        return { refunded: false };
      }

      if (booking.paymentStatus === 'refunded') {
        throw new Error('This booking has already been refunded');
      }

      const refundResult = await createRefund(booking.paymentIntentId);

      console.log('Refund successful:', refundResult);

      await updateBookingRefund(
        bookingId,
        refundResult.refundId,
        refundResult.amount
      );

      await cancelBooking(bookingId);

      return { refunded: true, ...refundResult };
    },
  });

  const rescheduleBooking = async (
    bookingId: string,
    newDate: string,
    newTime: string
  ) => {
    try {
      const updatedBookings = bookings.map((booking) =>
        booking.id === bookingId ? { ...booking, date: newDate, time: newTime } : booking
      );
      await saveBookings(updatedBookings);
    } catch (error) {
      console.error('Error rescheduling booking:', error);
      throw error;
    }
  };

  return {
    bookings,
    isLoading,
    addBooking,
    cancelBooking,
    cancelBookingWithRefund,
    rescheduleBooking,
    updateBookingPayment,
    updateBookingRefund,
  };
});
