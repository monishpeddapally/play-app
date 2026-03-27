// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { paymentIntentId } = await req.json();

    console.log('[Refund] Creating refund for payment intent:', paymentIntentId);

    const secretKey = Deno.env.get('STRIPE_SECRET_KEY');

    if (!secretKey) {
      console.error('[Refund] STRIPE_SECRET_KEY not configured');
      throw new Error('Payment system not configured');
    }

    const trimmedKey = secretKey.trim();

    if (!trimmedKey.startsWith('sk_test_') && !trimmedKey.startsWith('sk_live_')) {
      console.error('[Refund] Invalid STRIPE_SECRET_KEY format');
      throw new Error('Invalid Stripe secret key format');
    }

    const body = new URLSearchParams({
      'payment_intent': paymentIntentId,
    });

    console.log('[Refund] Calling Stripe API...');

    const response = await fetch('https://api.stripe.com/v1/refunds', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${trimmedKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': '2023-10-16',
      },
      body: body.toString(),
    });

    const responseText = await response.text();
    console.log('[Refund] Stripe response status:', response.status);

    if (!responseText || responseText.length === 0) {
      console.error('[Refund] Empty response from Stripe');
      throw new Error('Empty response from payment service');
    }

    const refund = JSON.parse(responseText);

    if (!response.ok) {
      const errorMessage = refund.error?.message || 'Refund failed';
      console.error('[Refund] Stripe API error:', refund.error);
      throw new Error(errorMessage);
    }

    console.log('[Refund] Success! Refund ID:', refund.id);

    return new Response(
      JSON.stringify({
        refundId: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );
  } catch (error) {
    console.error('[Refund] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    );
  }
});
