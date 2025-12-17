import React, { useState, useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import PayPalCheckoutModal from '@/components/PayPalCheckoutModal';
import { useUser } from './UserProvider';
import { trpc } from '@/lib/trpc';

interface PaymentModalState {
  visible: boolean;
  amount: number;
  approvalUrl: string | null;
  orderId: string | null;
  metadata?: Record<string, any>;
  resolve?: (result: { success?: boolean; canceled?: boolean; orderId?: string; captureId?: string }) => void;
  reject?: (error: Error) => void;
}

export const [PaymentContextProvider, usePayment] = createContextHook(() => {
  const [isInitialized] = useState(true);
  const { user } = useUser();

  const [paymentModal, setPaymentModal] = useState<PaymentModalState>({
    visible: false,
    amount: 0,
    approvalUrl: null,
    orderId: null,
  });

  const createOrderMutation = trpc.paypal.createOrder.useMutation();
  const captureOrderMutation = trpc.paypal.captureOrder.useMutation();
  const refundMutation = trpc.paypal.refund.useMutation();

  const processPayment = async (
    amount: number, 
    metadata?: Record<string, any>
  ): Promise<{ success?: boolean; canceled?: boolean; orderId?: string; captureId?: string }> => {
    try {
      if (!user) {
        throw new Error('User must be authenticated');
      }

      console.log('PaymentProvider: Creating PayPal order for amount:', amount);

      const { orderId, approvalUrl } = await createOrderMutation.mutateAsync({
        amount,
        currency: 'USD',
        description: metadata?.venueName ? `Booking at ${metadata.venueName}` : 'Payment',
        metadata,
      });

      if (!approvalUrl) {
        throw new Error('Failed to get PayPal approval URL');
      }

      console.log('PaymentProvider: Opening PayPal checkout:', orderId);

      return new Promise((resolve, reject) => {
        setPaymentModal({
          visible: true,
          amount,
          approvalUrl,
          orderId,
          metadata,
          resolve,
          reject,
        });
      });
    } catch (error: any) {
      console.error('Error creating PayPal order:', error);
      throw error;
    }
  };

  const handlePayPalApproval = useCallback(async (orderId: string) => {
    try {
      console.log('PaymentProvider: Capturing PayPal order:', orderId);
      
      const result = await captureOrderMutation.mutateAsync({ orderId });
      
      console.log('PaymentProvider: Payment captured successfully:', result);

      if (paymentModal.resolve) {
        paymentModal.resolve({ 
          success: true, 
          orderId: result.orderId,
          captureId: result.captureId,
        });
      }
      
      setPaymentModal({ 
        visible: false, 
        amount: 0, 
        approvalUrl: null, 
        orderId: null 
      });
    } catch (error: any) {
      console.error('Error capturing PayPal payment:', error);
      if (paymentModal.reject) {
        paymentModal.reject(error);
      }
      setPaymentModal({ 
        visible: false, 
        amount: 0, 
        approvalUrl: null, 
        orderId: null 
      });
    }
  }, [captureOrderMutation, paymentModal]);

  const handlePayPalCancel = useCallback(() => {
    console.log('PaymentProvider: PayPal checkout canceled');
    if (paymentModal.resolve) {
      paymentModal.resolve({ canceled: true });
    }
    setPaymentModal({ 
      visible: false, 
      amount: 0, 
      approvalUrl: null, 
      orderId: null 
    });
  }, [paymentModal]);

  const refundPayment = async (captureId: string, amount?: number, reason?: string) => {
    try {
      console.log('PaymentProvider: Refunding PayPal capture:', captureId);
      const result = await refundMutation.mutateAsync({
        captureId,
        amount,
        reason,
      });
      return result;
    } catch (error) {
      console.error('Error refunding payment:', error);
      throw error;
    }
  };

  return {
    isInitialized,
    processPayment,
    refundPayment,
    isLoading: createOrderMutation.isPending || captureOrderMutation.isPending || refundMutation.isPending,
    paymentModal,
    handlePayPalApproval,
    handlePayPalCancel,
  };
});

function PaymentModalWrapper({ children }: { children: React.ReactNode }) {
  const { paymentModal, handlePayPalApproval, handlePayPalCancel } = usePayment();

  return (
    <>
      {children}
      <PayPalCheckoutModal
        visible={paymentModal.visible}
        approvalUrl={paymentModal.approvalUrl}
        orderId={paymentModal.orderId}
        amount={paymentModal.amount}
        onApproval={handlePayPalApproval}
        onCancel={handlePayPalCancel}
        metadata={paymentModal.metadata}
      />
    </>
  );
}

export function PaymentProvider({ children }: { children: React.ReactNode }) {
  return (
    <PaymentContextProvider>
      <PaymentModalWrapper>
        {children}
      </PaymentModalWrapper>
    </PaymentContextProvider>
  );
}
