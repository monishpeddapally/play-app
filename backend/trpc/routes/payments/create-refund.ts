import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";

export const createRefundProcedure = publicProcedure
  .input(
    z.object({
      paymentIntentId: z.string(),
      amount: z.number().optional(),
      reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer']).optional().default('requested_by_customer'),
    })
  )
  .mutation(async ({ input }) => {
    console.log("[Refund] Creating refund for payment intent:", input.paymentIntentId);

    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
      console.error("[Refund] STRIPE_SECRET_KEY not configured");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment system not configured",
      });
    }

    const trimmedKey = secretKey.trim();
    
    if (!trimmedKey.startsWith('sk_test_') && !trimmedKey.startsWith('sk_live_')) {
      console.error("[Refund] Invalid STRIPE_SECRET_KEY format");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid payment configuration",
      });
    }

    const body = new URLSearchParams({
      'payment_intent': input.paymentIntentId,
      'reason': input.reason,
    });

    if (input.amount) {
      const amountInCents = Math.round(input.amount * 100);
      body.append('amount', amountInCents.toString());
      console.log('[Refund] Partial refund amount in cents:', amountInCents);
    } else {
      console.log('[Refund] Full refund');
    }

    let response: Response;
    let responseText: string;

    try {
      console.log('[Refund] Calling Stripe Refund API...');
      
      response = await fetch('https://api.stripe.com/v1/refunds', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${trimmedKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Stripe-Version': '2023-10-16',
        },
        body: body.toString(),
      });

      console.log('[Refund] Stripe response status:', response.status);
    } catch (fetchError: any) {
      console.error('[Refund] Fetch error:', fetchError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to connect to payment service: " + fetchError.message,
      });
    }

    try {
      responseText = await response.text();
      console.log('[Refund] Response body:', responseText.substring(0, 500));
    } catch (textError: any) {
      console.error('[Refund] Failed to read response:', textError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid payment service response",
      });
    }

    if (!responseText || responseText.length === 0) {
      console.error('[Refund] Empty response from Stripe');
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Empty response from payment service",
      });
    }

    let refund: any;
    try {
      refund = JSON.parse(responseText);
    } catch (parseError: any) {
      console.error('[Refund] JSON parse error:', parseError.message);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Payment service returned invalid response",
      });
    }

    if (!response.ok) {
      const errorMessage = refund.error?.message || 'Refund failed';
      const errorCode = refund.error?.code || 'unknown';
      console.error('[Refund] Stripe API error:', { code: errorCode, message: errorMessage });
      
      if (errorCode === 'charge_already_refunded') {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This payment has already been refunded",
        });
      }
      
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: errorMessage,
      });
    }

    if (!refund.id) {
      console.error('[Refund] No refund ID in response');
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Refund processing failed",
      });
    }

    console.log('[Refund] Success! Refund ID:', refund.id);
    console.log('[Refund] Amount:', refund.amount, 'Status:', refund.status);

    return {
      refundId: refund.id as string,
      amount: (refund.amount as number) / 100,
      status: refund.status as string,
      currency: refund.currency as string,
    };
  });
