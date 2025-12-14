import { useState, useEffect } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { collection, getDocs, addDoc, updateDoc, doc, query, where } from 'firebase/firestore';
import { Booking } from '@/types';
import { db, auth } from '@/lib/firebase';

export const [BookingsProvider, useBookings] = createContextHook(() => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      if (!auth.currentUser) {
        setBookings([]);
        setIsLoading(false);
        return;
      }

      const q = query(collection(db, 'bookings'), where('userId', '==', auth.currentUser.uid));
      const querySnapshot = await getDocs(q);
      
      const loadedBookings: Booking[] = [];
      querySnapshot.forEach((doc) => {
        loadedBookings.push({ id: doc.id, ...doc.data() } as Booking);
      });
      
      setBookings(loadedBookings);
    } catch (error) {
      console.error('Error loading bookings:', error);
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };



  const addBooking = async (booking: Omit<Booking, 'id' | 'status'>) => {
    try {
      if (!auth.currentUser) {
        throw new Error('User must be authenticated');
      }

      const newBooking = {
        ...booking,
        userId: auth.currentUser.uid,
        status: 'upcoming' as const,
      };
      
      const docRef = await addDoc(collection(db, 'bookings'), newBooking);
      const bookingWithId: Booking = { id: docRef.id, ...newBooking };
      
      setBookings([...bookings, bookingWithId]);
      return bookingWithId;
    } catch (error) {
      console.error('Error adding booking:', error);
      throw error;
    }
  };

  const cancelBooking = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'cancelled',
      });
      
      setBookings(bookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: 'cancelled' as const } : booking
      ));
    } catch (error) {
      console.error('Error cancelling booking:', error);
      throw error;
    }
  };

  const rescheduleBooking = async (
    bookingId: string,
    newDate: string,
    newTime: string
  ) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        date: newDate,
        time: newTime,
      });
      
      setBookings(bookings.map((booking) =>
        booking.id === bookingId ? { ...booking, date: newDate, time: newTime } : booking
      ));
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
    rescheduleBooking,
  };
});
