import { z } from 'zod';
import { protectedProcedure } from '../../create-context';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-12-15.clover',
});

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
      console.error('Error creating transfer:', error);
      throw new Error(error.message || 'Failed to create transfer');
    }
  });
