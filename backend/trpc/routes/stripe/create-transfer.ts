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

export const createTransferProcedure = protectedProcedure
  .input(
    z.object({
      amount: z.number(),
      destinationAccountId: z.string(),
      currency: z.string().default('usd'),
      metadata: z.record(z.string(), z.any()).optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      console.log('Creating transfer for split payment:', input);

      const stripe = getStripe();
      const transfer = await stripe.transfers.create(
        {
          amount: Math.round(input.amount * 100),
          currency: input.currency,
          destination: input.destinationAccountId,
          metadata: {
            userId: ctx.user.userId,
            ...input.metadata,
          },
        },
        {}
      );

      console.log('Transfer created:', transfer.id);

      return {
        transferId: transfer.id,
        amount: transfer.amount / 100,
        destination: transfer.destination,
      };
    } catch (error: any) {
      console.error('Error creating transfer:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to create transfer',
      });
    }
  });
