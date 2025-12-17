import React, { useState, useEffect } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { PaymentMethod, StripeCustomer } from '@/types';
import { useUser } from './UserProvider';
import { trpc } from '@/lib/trpc';

let StripeProvider: any;
let initStripe: any;
let useStripe: any;

if (Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const stripeModule = require('@stripe/stripe-react-native');
  StripeProvider = stripeModule.StripeProvider;
  initStripe = stripeModule.initStripe;
  useStripe = stripeModule.useStripe;
}

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

export const [PaymentContextProvider, usePayment] = createContextHook(() => {
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const { user, isSignedIn } = useUser();
  const stripe = Platform.OS !== 'web' && useStripe ? useStripe() : null;
  const { initPaymentSheet, presentPaymentSheet } = stripe || { initPaymentSheet: null, presentPaymentSheet: null };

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
    if (Platform.OS === 'web') {
      console.log('PaymentProvider: Web platform, Stripe native SDK not available');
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

  const createOrGetCustomer = async () => {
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
  };

  const processPayment = async (amount: number, metadata?: Record<string, any>) => {
    try {
      if (Platform.OS === 'web') {
        throw new Error('Payment processing is not available on web. Please use a mobile device.');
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
  };
});

export function PaymentProvider({ children }: { children: React.ReactNode }) {
  if (!STRIPE_PUBLISHABLE_KEY) {
    console.warn('EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set');
    return (
      <PaymentContextProvider>
        {children}
      </PaymentContextProvider>
    );
  }

  if (Platform.OS === 'web' || !StripeProvider) {
    return (
      <PaymentContextProvider>
        {children}
      </PaymentContextProvider>
    );
  }

  return (
    <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>
      <PaymentContextProvider>
        {children}
      </PaymentContextProvider>
    </StripeProvider>
  );
}
