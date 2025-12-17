import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
const PAYPAL_BASE_URL = process.env.PAYPAL_MODE === 'live' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

async function getPayPalAccessToken(): Promise<string> {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('PayPal auth error:', error);
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to authenticate with PayPal',
    });
  }

  const data = await response.json();
  return data.access_token;
}

export const createOrderProcedure = publicProcedure
  .input(
    z.object({
      amount: z.number().positive(),
      currency: z.string().default('USD'),
      description: z.string().optional(),
      metadata: z.record(z.string(), z.any()).optional(),
    })
  )
  .mutation(async ({ input }) => {
    console.log('PayPal: Creating order for amount:', input.amount);

    if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'PayPal credentials not configured',
      });
    }

    try {
      const accessToken = await getPayPalAccessToken();

      const orderPayload = {
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: input.currency.toUpperCase(),
              value: input.amount.toFixed(2),
            },
            description: input.description || 'Payment',
            custom_id: input.metadata ? JSON.stringify(input.metadata) : undefined,
          },
        ],
        application_context: {
          brand_name: 'Rork App',
          landing_page: 'NO_PREFERENCE',
          user_action: 'PAY_NOW',
          return_url: 'https://rork.app/paypal/success',
          cancel_url: 'https://rork.app/paypal/cancel',
        },
      };

      const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('PayPal create order error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create PayPal order',
        });
      }

      const order = await response.json();
      console.log('PayPal: Order created:', order.id);

      const approvalLink = order.links?.find((link: any) => link.rel === 'approve')?.href;

      return {
        orderId: order.id,
        approvalUrl: approvalLink,
        status: order.status,
      };
    } catch (error: any) {
      console.error('PayPal create order error:', error);
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to create PayPal order',
      });
    }
  });
