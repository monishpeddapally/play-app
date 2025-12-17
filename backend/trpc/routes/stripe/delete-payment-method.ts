import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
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
      throw new Error(error.message || 'Failed to delete payment method');
    }
  });
