import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';
import { TRPCError } from '@trpc/server';

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('STRIPE_SECRET_KEY is not set');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2025-12-15.clover',
});

export const deletePaymentMethodProcedure = protectedProcedure
  .input(
    z.object({
      paymentMethodId: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    try {
      console.log('Deleting payment method:', input.paymentMethodId);

      await stripe.paymentMethods.detach(input.paymentMethodId);

      console.log('Payment method deleted');

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting payment method:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to delete payment method',
        cause: error,
      });
    }
  });
