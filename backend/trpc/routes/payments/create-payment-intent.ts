import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import Stripe from "stripe";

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
    console.log("Creating payment intent:", input);

    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("STRIPE_SECRET_KEY not configured");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Stripe is not configured. Please add STRIPE_SECRET_KEY.",
      });
    }

    let stripe: Stripe;
    try {
      stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2025-12-15.clover",
      });
    } catch (error: any) {
      console.error("Failed to initialize Stripe:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to initialize payment processor",
      });
    }

    try {
      console.log('💳 Stripe API Key (first 15 chars):', process.env.STRIPE_SECRET_KEY?.substring(0, 15) + '...');
      console.log('💰 Creating payment intent with amount:', Math.round(input.amount * 100), 'cents');
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(input.amount * 100),
        currency: input.currency,
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          venueId: input.venueId,
          venueName: input.venueName,
          date: input.date,
          time: input.time,
        },
      });

      console.log('✅ Payment intent created successfully!');
      console.log('   - ID:', paymentIntent.id);
      console.log('   - Amount:', paymentIntent.amount, 'cents');
      console.log('   - Status:', paymentIntent.status);
      console.log('   - Currency:', paymentIntent.currency);
      console.log('   - Client Secret:', paymentIntent.client_secret ? 'Present' : 'Missing');

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error: any) {
      console.error('❌ Stripe API Error:', error.message);
      console.error('   - Type:', error.type);
      console.error('   - Code:', error.code);
      if (error.raw) {
        console.error('   - Raw:', JSON.stringify(error.raw, null, 2));
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Failed to create payment intent",
      });
    }
  });
