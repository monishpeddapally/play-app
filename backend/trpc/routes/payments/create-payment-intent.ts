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
    console.log("Creating payment intent:", JSON.stringify(input));

    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
      console.error("STRIPE_SECRET_KEY not configured");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Stripe is not configured. Please add STRIPE_SECRET_KEY.",
      });
    }

    if (!secretKey.startsWith('sk_')) {
      console.error("Invalid STRIPE_SECRET_KEY format - must start with sk_");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid Stripe configuration",
      });
    }

    try {
      const amountInCents = Math.round(input.amount * 100);
      console.log('💰 Creating payment intent with amount:', amountInCents, 'cents');
      
      const response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          'amount': amountInCents.toString(),
          'currency': input.currency,
          'automatic_payment_methods[enabled]': 'true',
          'metadata[venueId]': input.venueId,
          'metadata[venueName]': input.venueName,
          'metadata[date]': input.date,
          'metadata[time]': input.time,
        }).toString(),
      });

      const responseText = await response.text();
      console.log('Stripe response status:', response.status);
      
      let paymentIntent;
      try {
        paymentIntent = JSON.parse(responseText);
      } catch {
        console.error('Failed to parse Stripe response:', responseText.substring(0, 200));
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Invalid response from payment processor",
        });
      }

      if (!response.ok) {
        console.error('Stripe API error:', paymentIntent.error?.message || 'Unknown error');
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: paymentIntent.error?.message || "Failed to create payment intent",
        });
      }

      console.log('✅ Payment intent created successfully!');
      console.log('   - ID:', paymentIntent.id);
      console.log('   - Client Secret:', paymentIntent.client_secret ? 'Present' : 'Missing');

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error: any) {
      console.error('❌ Payment error:', error.message || error);
      
      if (error instanceof TRPCError) {
        throw error;
      }
      
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Failed to process payment",
      });
    }
  });
