import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';
import { TRPCError } from '@trpc/server';

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('STRIPE_SECRET_KEY is not set');
}

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2024-11-20.acacia' as any,
  });
};

export const savePaymentMethodProcedure = protectedProcedure
  .input(
    z.object({
      paymentMethodId: z.string(),
      customerId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      console.log('Attaching payment method to customer:', input);

      const stripe = getStripe();
      const paymentMethod = await stripe.paymentMethods.attach(
        input.paymentMethodId,
        {
          customer: input.customerId,
        }
      );

      await stripe.customers.update(input.customerId, {
        invoice_settings: {
          default_payment_method: input.paymentMethodId,
        },
      });

      console.log('Payment method saved:', paymentMethod.id);

      return {
        paymentMethodId: paymentMethod.id,
        type: paymentMethod.type,
        card: paymentMethod.card ? {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year,
        } : null,
      };
    } catch (error: any) {
      console.error('Error saving payment method:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to save payment method',
      });
    }
  });
