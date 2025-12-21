import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Booking } from '@/types';
import { useUser } from './UserProvider';
import { trpcVanilla } from '@/lib/trpc';
import { useMutation } from '@tanstack/react-query';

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

  const loadBookings = async (userId: string) => {
    try {
      console.log('BookingsProvider: Loading bookings for user:', userId);
      const stored = await AsyncStorage.getItem(`bookings_${userId}`);
      const loadedBookings: Booking[] = stored ? JSON.parse(stored) : [];
      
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

      console.log('BookingsProvider: Creating booking via API:', booking);
      
      const savedBooking = await trpcVanilla.bookings.createBooking.mutate({
        venue_id: booking.venueId || 'unknown',
        venueName: booking.venueName,
        sport: booking.sport,
        date: booking.date,
        time: booking.time,
        price: booking.price,
        totalSlots: booking.totalSlots || 1,
        paymentIntentId: booking.paymentIntentId,
      });

      console.log('BookingsProvider: Booking saved to database:', savedBooking);

      const newBooking: Booking = {
        ...booking,
        id: savedBooking.id,
        userId: savedBooking.userId,
        status: 'upcoming' as const,
        paymentIntentId: savedBooking.paymentIntentId,
        paymentStatus: 'succeeded',
      };
      
      const updatedBookings = [...bookings, newBooking];
      await saveBookings(updatedBookings);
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

      const refundResult = await trpcVanilla.payments.createRefund.mutate({
        paymentIntentId: booking.paymentIntentId,
      });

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
