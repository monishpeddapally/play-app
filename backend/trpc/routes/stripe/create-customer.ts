import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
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
      throw new Error(error.message || 'Failed to create customer');
    }
  });
