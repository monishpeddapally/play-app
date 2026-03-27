import { supabase } from './supabase-client';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

export async function createPaymentIntent(params: {
  amount: number;
  currency?: string;
  venueId: string;
  venueName: string;
  date: string;
  time: string;
}): Promise<{ clientSecret: string; paymentIntentId: string }> {
  console.log('[Supabase Function] Creating payment intent:', params);

  const { data, error } = await supabase.functions.invoke('create-payment-intent', {
    body: params,
  });

  if (error) {
    console.error('[Supabase Function] Payment intent error:', error);
    throw new Error(error.message || 'Failed to create payment intent');
  }

  if (data.error) {
    console.error('[Supabase Function] Payment intent failed:', data.error);
    throw new Error(data.error);
  }

  console.log('[Supabase Function] Payment intent created:', data.paymentIntentId);
  return data;
}

export async function createBooking(params: {
  venue_id: string;
  venueName: string;
  sport: string;
  date: string;
  time: string;
  price: number;
  totalSlots?: number;
  paymentIntentId?: string;
}): Promise<any> {
  console.log('[Supabase Function] Creating booking:', params);

  const { data, error } = await supabase.functions.invoke('create-booking', {
    body: params,
  });

  if (error) {
    console.error('[Supabase Function] Booking error:', error);
    throw new Error(error.message || 'Failed to create booking');
  }

  if (data.error) {
    console.error('[Supabase Function] Booking failed:', data.error);
    throw new Error(data.error);
  }

  console.log('[Supabase Function] Booking created:', data.id);
  return data;
}

export async function createRefund(paymentIntentId: string): Promise<{
  refundId: string;
  amount: number;
  status: string;
}> {
  console.log('[Supabase Function] Creating refund for:', paymentIntentId);

  const { data, error } = await supabase.functions.invoke('create-refund', {
    body: { paymentIntentId },
  });

  if (error) {
    console.error('[Supabase Function] Refund error:', error);
    throw new Error(error.message || 'Failed to create refund');
  }

  if (data.error) {
    console.error('[Supabase Function] Refund failed:', data.error);
    throw new Error(data.error);
  }

  console.log('[Supabase Function] Refund created:', data.refundId);
  return data;
}
