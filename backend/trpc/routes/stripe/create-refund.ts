import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-12-15.clover',
});

export const createRefundProcedure = protectedProcedure
  .input(
    z.object({
      paymentIntentId: z.string(),
      amount: z.number().optional(),
      reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer']).optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      console.log('Creating refund:', input);

      const refundData: Stripe.RefundCreateParams = {
        payment_intent: input.paymentIntentId,
      };

      if (input.amount) {
        refundData.amount = Math.round(input.amount * 100);
      }

      if (input.reason) {
        refundData.reason = input.reason;
      }

      const refund = await stripe.refunds.create(refundData);

      console.log('Refund created:', refund.id);

      return {
        refundId: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
      };
    } catch (error: any) {
      console.error('Error creating refund:', error);
      throw new Error(error.message || 'Failed to create refund');
    }
  });
