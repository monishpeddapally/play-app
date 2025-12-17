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

export const deletePaymentMethodProcedure = protectedProcedure
  .input(
    z.object({
      paymentMethodId: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    try {
      console.log('Deleting payment method:', input.paymentMethodId);

      const stripe = getStripe();
      await stripe.paymentMethods.detach(input.paymentMethodId);

      console.log('Payment method deleted');

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting payment method:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to delete payment method',
      });
    }
  });
