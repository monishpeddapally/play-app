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
