import { StripeProvider as StripeProviderNative } from '@stripe/stripe-react-native';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function StripeProvider({ children }: Props) {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";

  return (
    <StripeProviderNative 
      publishableKey={publishableKey} 
      urlScheme="courtbooking"
    >
      {children as any}
    </StripeProviderNative>
  );
}
