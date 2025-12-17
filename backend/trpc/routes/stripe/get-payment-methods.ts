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

export const getPaymentMethodsProcedure = protectedProcedure
  .input(
    z.object({
      customerId: z.string(),
    })
  )
  .query(async ({ input }) => {
    try {
      console.log('Fetching payment methods for customer:', input.customerId);

      const paymentMethods = await stripe.paymentMethods.list({
        customer: input.customerId,
        type: 'card',
      });

      console.log('Found payment methods:', paymentMethods.data.length);

      return paymentMethods.data.map((pm) => ({
        id: pm.id,
        type: pm.type,
        card: pm.card ? {
          brand: pm.card.brand,
          last4: pm.card.last4,
          expMonth: pm.card.exp_month,
          expYear: pm.card.exp_year,
        } : null,
      }));
    } catch (error: any) {
      console.error('Error fetching payment methods:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to fetch payment methods',
        cause: error,
      });
    }
  });
