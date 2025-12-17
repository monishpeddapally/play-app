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

export const createPaymentIntentProcedure = protectedProcedure
  .input(
    z.object({
      amount: z.number(),
      currency: z.string().default('usd'),
      customerId: z.string().optional(),
      paymentMethodId: z.string().optional(),
      metadata: z.record(z.string(), z.any()).optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      console.log('Creating payment intent:', input);

      const stripe = getStripe();
      const paymentIntentData: Stripe.PaymentIntentCreateParams = {
        amount: Math.round(input.amount * 100),
        currency: input.currency,
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          userId: ctx.user.userId,
          ...input.metadata,
        },
      };

      if (input.customerId) {
        paymentIntentData.customer = input.customerId;
      }

      if (input.paymentMethodId) {
        paymentIntentData.payment_method = input.paymentMethodId;
        paymentIntentData.confirm = true;
        paymentIntentData.return_url = 'rorkapp://payment-success';
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

      console.log('Payment intent created:', paymentIntent.id);

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status,
      };
    } catch (error: any) {
      console.error('Error creating payment intent:', error?.message || error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to create payment intent',
      });
    }
  });
