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

      console.log("Payment intent created:", paymentIntent.id);

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error: any) {
      console.error("Stripe error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Failed to create payment intent",
      });
    }
  });
