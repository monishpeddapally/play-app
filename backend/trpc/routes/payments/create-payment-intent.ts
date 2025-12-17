import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";

export const createPaymentIntentProcedure = publicProcedure
  .input(
    z.object({
      amount: z.number().min(1),
      currency: z.string().default("usd"),
      venueId: z.string(),
      venueName: z.string(),
      date: z.string(),
      time: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    console.log("[Payment] Creating payment intent:", JSON.stringify(input));

    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
      console.error("[Payment] STRIPE_SECRET_KEY not configured");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment system not configured. Please add STRIPE_SECRET_KEY.",
      });
    }

    const trimmedKey = secretKey.trim();
    
    if (!trimmedKey.startsWith('sk_test_') && !trimmedKey.startsWith('sk_live_')) {
      console.error("[Payment] Invalid STRIPE_SECRET_KEY format. Key starts with:", trimmedKey.substring(0, 8));
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid Stripe secret key format. Key must start with sk_test_ or sk_live_",
      });
    }

    const amountInCents = Math.round(input.amount * 100);
    
    if (amountInCents < 50) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Amount must be at least $0.50",
      });
    }
    
    console.log('[Payment] Amount in cents:', amountInCents);

    let response: Response;
    let responseText: string;

    try {
      const body = new URLSearchParams({
        'amount': amountInCents.toString(),
        'currency': input.currency,
        'automatic_payment_methods[enabled]': 'true',
        'metadata[venueId]': input.venueId,
        'metadata[venueName]': input.venueName,
        'metadata[date]': input.date,
        'metadata[time]': input.time,
      });

      console.log('[Payment] Calling Stripe API with key starting:', trimmedKey.substring(0, 12) + '...');
      
      response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${trimmedKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Stripe-Version': '2023-10-16',
        },
        body: body.toString(),
      });

      console.log('[Payment] Stripe response status:', response.status);
      console.log('[Payment] Stripe response headers:', JSON.stringify(Object.fromEntries(response.headers.entries())));
    } catch (fetchError: any) {
      console.error('[Payment] Fetch error:', fetchError.message, fetchError.stack);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to connect to payment service: " + fetchError.message,
      });
    }

    try {
      responseText = await response.text();
      console.log('[Payment] Response length:', responseText.length);
      console.log('[Payment] Response body:', responseText.substring(0, 500));
    } catch (textError: any) {
      console.error('[Payment] Failed to read response:', textError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid payment service response",
      });
    }

    if (!responseText || responseText.length === 0) {
      console.error('[Payment] Empty response from Stripe');
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Empty response from payment service",
      });
    }

    let paymentIntent: any;
    try {
      paymentIntent = JSON.parse(responseText);
    } catch (parseError: any) {
      console.error('[Payment] JSON parse error:', parseError.message);
      console.error('[Payment] Raw response (first 500 chars):', responseText.substring(0, 500));
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment service returned invalid JSON response",
      });
    }

    if (!response.ok) {
      const errorType = paymentIntent.error?.type || 'unknown';
      const errorCode = paymentIntent.error?.code || 'unknown';
      const errorMessage = paymentIntent.error?.message || 'Payment failed';
      console.error('[Payment] Stripe API error:', { type: errorType, code: errorCode, message: errorMessage });
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: errorMessage,
      });
    }

    if (!paymentIntent.client_secret) {
      console.error('[Payment] No client_secret in response. Full response:', JSON.stringify(paymentIntent));
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment initialization failed - no client secret",
      });
    }

    console.log('[Payment] Success! PaymentIntent ID:', paymentIntent.id);

    return {
      clientSecret: paymentIntent.client_secret as string,
      paymentIntentId: paymentIntent.id as string,
    };
  });
