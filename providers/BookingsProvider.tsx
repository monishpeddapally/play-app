import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Booking } from '@/types';
import { bookings as mockBookings } from '@/mocks/bookings';

export const [BookingsProvider, useBookings] = createContextHook(() => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const stored = await AsyncStorage.getItem('bookings');
      if (stored) {
        setBookings(JSON.parse(stored));
      } else {
        setBookings(mockBookings);
        await AsyncStorage.setItem('bookings', JSON.stringify(mockBookings));
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
      setBookings(mockBookings);
    } finally {
      setIsLoading(false);
    }
  };

  const saveBookings = async (newBookings: Booking[]) => {
    try {
      await AsyncStorage.setItem('bookings', JSON.stringify(newBookings));
      setBookings(newBookings);
    } catch (error) {
      console.error('Error saving bookings:', error);
    }
  };

  const addBooking = async (booking: Omit<Booking, 'id' | 'status'>) => {
    const newBooking: Booking = {
      ...booking,
      id: Date.now().toString(),
      status: 'upcoming',
    };
    const updatedBookings = [...bookings, newBooking];
    await saveBookings(updatedBookings);
    return newBooking;
  };

  const cancelBooking = async (bookingId: string) => {
    const updatedBookings = bookings.map((booking) =>
      booking.id === bookingId ? { ...booking, status: 'cancelled' as const } : booking
    );
    await saveBookings(updatedBookings);
  };

  const rescheduleBooking = async (
    bookingId: string,
    newDate: string,
    newTime: string
  ) => {
    const updatedBookings = bookings.map((booking) =>
      booking.id === bookingId ? { ...booking, date: newDate, time: newTime } : booking
    );
    await saveBookings(updatedBookings);
  };

  return {
    bookings,
    isLoading,
    addBooking,
    cancelBooking,
    rescheduleBooking,
  };
});
