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

export const createCustomerProcedure = protectedProcedure
  .input(
    z.object({
      email: z.string().email(),
      name: z.string().optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      console.log('Creating Stripe customer:', input);

      const stripe = getStripe();
      const customer = await stripe.customers.create({
        email: input.email,
        name: input.name,
        metadata: {
          userId: ctx.user.userId,
        },
      });

      console.log('Stripe customer created:', customer.id);

      return {
        customerId: customer.id,
      };
    } catch (error: any) {
      console.error('Error creating customer:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to create customer',
      });
    }
  });
