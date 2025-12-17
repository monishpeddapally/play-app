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
      console.error('Error creating customer:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to create customer',
        cause: error,
      });
    }
  });
