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

export const refundProcedure = publicProcedure
  .input(
    z.object({
      captureId: z.string(),
      amount: z.number().positive().optional(),
      currency: z.string().default('USD'),
      reason: z.string().optional(),
    })
  )
  .mutation(async ({ input }) => {
    console.log('PayPal: Refunding capture:', input.captureId);

    if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'PayPal credentials not configured',
      });
    }

    try {
      const accessToken = await getPayPalAccessToken();

      const refundPayload: any = {};
      
      if (input.amount) {
        refundPayload.amount = {
          value: input.amount.toFixed(2),
          currency_code: input.currency.toUpperCase(),
        };
      }
      
      if (input.reason) {
        refundPayload.note_to_payer = input.reason;
      }

      const response = await fetch(
        `${PAYPAL_BASE_URL}/v2/payments/captures/${input.captureId}/refund`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: Object.keys(refundPayload).length > 0 ? JSON.stringify(refundPayload) : undefined,
        }
      );

      if (!response.ok) {
        const error = await response.text();
        console.error('PayPal refund error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to refund PayPal payment',
        });
      }

      const refundData = await response.json();
      console.log('PayPal: Refund completed:', refundData.id);

      return {
        refundId: refundData.id,
        status: refundData.status,
        amount: refundData.amount ? parseFloat(refundData.amount.value) : undefined,
      };
    } catch (error: any) {
      console.error('PayPal refund error:', error);
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Failed to refund PayPal payment',
      });
    }
  });
