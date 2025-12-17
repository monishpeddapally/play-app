import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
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
      throw new Error(error.message || 'Failed to fetch payment methods');
    }
  });
