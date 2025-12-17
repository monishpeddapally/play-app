import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';
import { TRPCError } from '@trpc/server';

let stripeInstance: Stripe | null = null;

const getStripe = (): Stripe => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Payment service is not configured',
    });
  }
  
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  
  return stripeInstance;
};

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

      const stripe = getStripe();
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
      console.error('Error creating refund:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to create refund',
      });
    }
  });
