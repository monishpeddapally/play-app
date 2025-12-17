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
        message: "Payment system not configured",
      });
    }

    if (!secretKey.startsWith('sk_')) {
      console.error("[Payment] Invalid STRIPE_SECRET_KEY format");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment configuration error",
      });
    }

    const amountInCents = Math.round(input.amount * 100);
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

      console.log('[Payment] Calling Stripe API...');
      
      response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      console.log('[Payment] Stripe response status:', response.status);
    } catch (fetchError: any) {
      console.error('[Payment] Fetch error:', fetchError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to connect to payment service",
      });
    }

    try {
      responseText = await response.text();
      console.log('[Payment] Response length:', responseText.length);
      console.log('[Payment] Response preview:', responseText.substring(0, 100));
    } catch (textError: any) {
      console.error('[Payment] Failed to read response:', textError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid payment service response",
      });
    }

    let paymentIntent: any;
    try {
      paymentIntent = JSON.parse(responseText);
    } catch {
      console.error('[Payment] JSON parse error. Raw response:', responseText.substring(0, 300));
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment service returned invalid data",
      });
    }

    if (!response.ok) {
      const errorMessage = paymentIntent.error?.message || 'Payment failed';
      console.error('[Payment] Stripe error:', errorMessage);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: errorMessage,
      });
    }

    if (!paymentIntent.client_secret) {
      console.error('[Payment] No client_secret in response');
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment initialization failed",
      });
    }

    console.log('[Payment] Success! PaymentIntent ID:', paymentIntent.id);

    return {
      clientSecret: paymentIntent.client_secret as string,
      paymentIntentId: paymentIntent.id as string,
    };
  });
