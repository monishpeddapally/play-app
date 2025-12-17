import React, { useState, useEffect, useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PaymentFormModal, { CardDetails } from '@/components/PaymentFormModal';

import { PaymentMethod, StripeCustomer } from '@/types';
import { useUser } from './UserProvider';
import { trpc } from '@/lib/trpc';
import { StripeProvider, initStripe, useStripe, isStripeAvailable } from './stripe';
export type { Props as StripeProviderProps } from '@stripe/stripe-react-native';

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

interface PaymentModalState {
  visible: boolean;
  amount: number;
  metadata?: Record<string, any>;
  resolve?: (result: { success?: boolean; canceled?: boolean; paymentIntentId?: string }) => void;
  reject?: (error: Error) => void;
}

export const [PaymentContextProvider, usePayment] = createContextHook(() => {
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const { user, isSignedIn } = useUser();
  const stripe = isStripeAvailable && useStripe ? useStripe() : null;
  const { initPaymentSheet, presentPaymentSheet } = stripe || { initPaymentSheet: null, presentPaymentSheet: null };

  const [paymentModal, setPaymentModal] = useState<PaymentModalState>({
    visible: false,
    amount: 0,
  });

  const createCustomerMutation = trpc.stripe.createCustomer.useMutation();
  const createPaymentIntentMutation = trpc.stripe.createPaymentIntent.useMutation();
  const savePaymentMethodMutation = trpc.stripe.savePaymentMethod.useMutation();
  const deletePaymentMethodMutation = trpc.stripe.deletePaymentMethod.useMutation();
  const createRefundMutation = trpc.stripe.createRefund.useMutation();
  const createTransferMutation = trpc.stripe.createTransfer.useMutation();

  const paymentMethodsQuery = trpc.stripe.getPaymentMethods.useQuery(
    { customerId: stripeCustomerId || '' },
    {
      enabled: !!stripeCustomerId,
    }
  );

  useEffect(() => {
    if (paymentMethodsQuery.data) {
      console.log('PaymentProvider: Loaded payment methods:', paymentMethodsQuery.data.length);
      setPaymentMethods(paymentMethodsQuery.data);
    }
  }, [paymentMethodsQuery.data]);

  useEffect(() => {
    if (!isStripeAvailable) {
      console.log('PaymentProvider: Stripe native SDK not available on this platform');
      setIsInitialized(true);
      return;
    }

    if (STRIPE_PUBLISHABLE_KEY && !isInitialized && initStripe) {
      console.log('PaymentProvider: Initializing Stripe');
      initStripe({
        publishableKey: STRIPE_PUBLISHABLE_KEY,
        merchantIdentifier: 'merchant.com.rorkapp',
      }).then(() => {
        console.log('PaymentProvider: Stripe initialized');
        setIsInitialized(true);
      }).catch((error: any) => {
        console.error('PaymentProvider: Failed to initialize Stripe:', error);
      });
    }
  }, [isInitialized]);

  useEffect(() => {
    if (isSignedIn && user) {
      loadStripeCustomer(user.id);
    } else {
      console.log('PaymentProvider: No user, clearing customer');
      setStripeCustomerId(null);
      setPaymentMethods([]);
    }
  }, [isSignedIn, user]);

  const loadStripeCustomer = async (userId: string) => {
    try {
      console.log('PaymentProvider: Loading Stripe customer for user:', userId);
      const stored = await AsyncStorage.getItem(`stripe_customer_${userId}`);
      if (stored) {
        const customer: StripeCustomer = JSON.parse(stored);
        setStripeCustomerId(customer.customerId);
      } else {
        console.log('PaymentProvider: No stored customer found');
      }
    } catch (error) {
      console.error('Error loading Stripe customer:', error);
    }
  };

  const createOrGetCustomer = useCallback(async () => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    if (stripeCustomerId) {
      return stripeCustomerId;
    }

    try {
      console.log('PaymentProvider: Creating Stripe customer');
      const result = await createCustomerMutation.mutateAsync({
        email: user.email,
        name: user.name,
      });

      const customer: StripeCustomer = {
        customerId: result.customerId,
        email: user.email,
        name: user.name,
      };

      await AsyncStorage.setItem(`stripe_customer_${user.id}`, JSON.stringify(customer));
      setStripeCustomerId(result.customerId);

      return result.customerId;
    } catch (error) {
      console.error('Error creating customer:', error);
      throw error;
    }
  }, [user, stripeCustomerId, createCustomerMutation]);

  const processPayment = async (amount: number, metadata?: Record<string, any>): Promise<{ success?: boolean; canceled?: boolean; paymentIntentId?: string }> => {
    try {
      if (!isStripeAvailable) {
        console.log('PaymentProvider: Using web payment form');
        return new Promise((resolve, reject) => {
          setPaymentModal({
            visible: true,
            amount,
            metadata,
            resolve,
            reject,
          });
        });
      }

      if (!user) {
        throw new Error('User must be authenticated');
      }

      if (!initPaymentSheet || !presentPaymentSheet) {
        throw new Error('Stripe is not initialized');
      }

      console.log('PaymentProvider: Processing payment:', amount);
      const customerId = await createOrGetCustomer();

      const { clientSecret, paymentIntentId } = await createPaymentIntentMutation.mutateAsync({
        amount,
        currency: 'usd',
        customerId,
        metadata,
      });

      if (!clientSecret) {
        throw new Error('Failed to create payment intent');
      }

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Rork App',
        customerId,
        paymentIntentClientSecret: clientSecret,
        defaultBillingDetails: {
          name: user.name,
          email: user.email,
        },
        allowsDelayedPaymentMethods: false,
      });

      if (initError) {
        console.error('Error initializing payment sheet:', initError);
        throw new Error(initError.message);
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code === 'Canceled') {
          return { canceled: true };
        }
        console.error('Error presenting payment sheet:', presentError);
        throw new Error(presentError.message);
      }

      console.log('PaymentProvider: Payment successful');
      return { success: true, paymentIntentId };
    } catch (error: any) {
      console.error('Error processing payment:', error);
      throw error;
    }
  };

  const handleWebPaymentSubmit = useCallback(async (cardDetails: CardDetails) => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    console.log('PaymentProvider: Processing web payment');
    const customerId = await createOrGetCustomer();

    const { paymentIntentId } = await createPaymentIntentMutation.mutateAsync({
      amount: paymentModal.amount,
      currency: 'usd',
      customerId,
      metadata: {
        ...paymentModal.metadata,
        cardLast4: cardDetails.cardNumber.slice(-4),
        platform: 'web',
      },
    });

    if (!paymentIntentId) {
      throw new Error('Failed to create payment');
    }

    console.log('PaymentProvider: Web payment successful');
    
    if (paymentModal.resolve) {
      paymentModal.resolve({ success: true, paymentIntentId });
    }
    setPaymentModal({ visible: false, amount: 0 });
  }, [user, paymentModal, createOrGetCustomer, createPaymentIntentMutation]);

  const handleWebPaymentClose = useCallback(() => {
    if (paymentModal.resolve) {
      paymentModal.resolve({ canceled: true });
    }
    setPaymentModal({ visible: false, amount: 0 });
  }, [paymentModal]);

  const savePaymentMethod = async (paymentMethodId: string) => {
    try {
      if (!stripeCustomerId) {
        throw new Error('No Stripe customer found');
      }

      console.log('PaymentProvider: Saving payment method');
      const result = await savePaymentMethodMutation.mutateAsync({
        paymentMethodId,
        customerId: stripeCustomerId,
      });

      await paymentMethodsQuery.refetch();

      return result;
    } catch (error) {
      console.error('Error saving payment method:', error);
      throw error;
    }
  };

  const deletePaymentMethod = async (paymentMethodId: string) => {
    try {
      console.log('PaymentProvider: Deleting payment method:', paymentMethodId);
      await deletePaymentMethodMutation.mutateAsync({ paymentMethodId });
      await paymentMethodsQuery.refetch();
    } catch (error) {
      console.error('Error deleting payment method:', error);
      throw error;
    }
  };

  const refundPayment = async (
    paymentIntentId: string,
    amount?: number,
    reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer'
  ) => {
    try {
      console.log('PaymentProvider: Refunding payment:', paymentIntentId);
      const result = await createRefundMutation.mutateAsync({
        paymentIntentId,
        amount,
        reason,
      });

      return result;
    } catch (error) {
      console.error('Error refunding payment:', error);
      throw error;
    }
  };

  const splitPayment = async (
    amount: number,
    destinationAccountId: string,
    metadata?: Record<string, any>
  ) => {
    try {
      console.log('PaymentProvider: Creating transfer for split payment');
      const result = await createTransferMutation.mutateAsync({
        amount,
        destinationAccountId,
        currency: 'usd',
        metadata,
      });

      return result;
    } catch (error) {
      console.error('Error creating transfer:', error);
      throw error;
    }
  };

  return {
    stripeCustomerId,
    paymentMethods,
    isInitialized,
    processPayment,
    savePaymentMethod,
    deletePaymentMethod,
    refundPayment,
    splitPayment,
    isLoading: 
      createCustomerMutation.isPending ||
      createPaymentIntentMutation.isPending ||
      savePaymentMethodMutation.isPending ||
      deletePaymentMethodMutation.isPending ||
      createRefundMutation.isPending ||
      createTransferMutation.isPending ||
      paymentMethodsQuery.isLoading,
    paymentModal,
    handleWebPaymentSubmit,
    handleWebPaymentClose,
  };
});

function PaymentModalWrapper({ children }: { children: React.ReactNode }) {
  const { paymentModal, handleWebPaymentSubmit, handleWebPaymentClose } = usePayment();

  return (
    <>
      {children}
      <PaymentFormModal
        visible={paymentModal.visible}
        onClose={handleWebPaymentClose}
        onSubmit={handleWebPaymentSubmit}
        amount={paymentModal.amount}
        metadata={paymentModal.metadata}
      />
    </>
  );
}

export function PaymentProvider({ children }: { children: React.ReactNode }) {
  if (!STRIPE_PUBLISHABLE_KEY) {
    console.warn('EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set');
    return (
      <PaymentContextProvider>
        <PaymentModalWrapper>
          {children}
        </PaymentModalWrapper>
      </PaymentContextProvider>
    );
  }

  if (!isStripeAvailable || !StripeProvider) {
    return (
      <PaymentContextProvider>
        <PaymentModalWrapper>
          {children}
        </PaymentModalWrapper>
      </PaymentContextProvider>
    );
  }

  const NativeStripeProvider = StripeProvider as React.ComponentType<{ publishableKey: string; children: React.ReactNode }>;

  return (
    <NativeStripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>
      <PaymentContextProvider>
        <PaymentModalWrapper>
          {children}
        </PaymentModalWrapper>
      </PaymentContextProvider>
    </NativeStripeProvider>
  );
}
