// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { amount, currency = 'usd', venueId, venueName, date, time } = await req.json();

    console.log('[Payment] Creating payment intent:', { amount, currency, venueId, venueName, date, time });

    const secretKey = Deno.env.get('STRIPE_SECRET_KEY');

    if (!secretKey) {
      console.error('[Payment] STRIPE_SECRET_KEY not configured');
      throw new Error('Payment system not configured');
    }

    const trimmedKey = secretKey.trim();

    if (!trimmedKey.startsWith('sk_test_') && !trimmedKey.startsWith('sk_live_')) {
      console.error('[Payment] Invalid STRIPE_SECRET_KEY format');
      throw new Error('Invalid Stripe secret key format');
    }

    const amountInCents = Math.round(amount * 100);

    if (amountInCents < 50) {
      throw new Error('Amount must be at least $0.50');
    }

    console.log('[Payment] Amount in cents:', amountInCents);

    const body = new URLSearchParams({
      'amount': amountInCents.toString(),
      'currency': currency,
      'automatic_payment_methods[enabled]': 'true',
      'metadata[venueId]': venueId,
      'metadata[venueName]': venueName,
      'metadata[date]': date,
      'metadata[time]': time,
    });

    console.log('[Payment] Calling Stripe API...');

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${trimmedKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': '2023-10-16',
      },
      body: body.toString(),
    });

    const responseText = await response.text();
    console.log('[Payment] Stripe response status:', response.status);

    if (!responseText || responseText.length === 0) {
      console.error('[Payment] Empty response from Stripe');
      throw new Error('Empty response from payment service');
    }

    const paymentIntent = JSON.parse(responseText);

    if (!response.ok) {
      const errorMessage = paymentIntent.error?.message || 'Payment failed';
      console.error('[Payment] Stripe API error:', paymentIntent.error);
      throw new Error(errorMessage);
    }

    if (!paymentIntent.client_secret) {
      console.error('[Payment] No client_secret in response');
      throw new Error('Payment initialization failed');
    }

    console.log('[Payment] Success! PaymentIntent ID:', paymentIntent.id);

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );
  } catch (error) {
    console.error('[Payment] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    );
  }
});
