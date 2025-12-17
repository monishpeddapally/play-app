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

export const captureOrderProcedure = publicProcedure
  .input(
    z.object({
      orderId: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    console.log('PayPal: Capturing order:', input.orderId);

    if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'PayPal credentials not configured',
      });
    }

    try {
      const accessToken = await getPayPalAccessToken();

      const response = await fetch(
        `${PAYPAL_BASE_URL}/v2/checkout/orders/${input.orderId}/capture`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const error = await response.text();
        console.error('PayPal capture error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to capture PayPal payment',
        });
      }

      const captureData = await response.json();
      console.log('PayPal: Payment captured:', captureData.id);

      const captureId = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id;
      const amount = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.amount;

      return {
        orderId: captureData.id,
        captureId,
        status: captureData.status,
        amount: amount ? parseFloat(amount.value) : undefined,
        currency: amount?.currency_code,
      };
    } catch (error: any) {
      console.error('PayPal capture error:', error);
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to capture PayPal payment',
      });
    }
  });
