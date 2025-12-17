import { StripeProvider as StripeProviderNative } from '@stripe/stripe-react-native';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function StripeProvider({ children }: Props) {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
  const merchantIdentifier = process.env.EXPO_PUBLIC_APPLE_MERCHANT_ID || "merchant.com.rork.courtbooking";

  return (
    <StripeProviderNative 
      publishableKey={publishableKey} 
      merchantIdentifier={merchantIdentifier}
      urlScheme="courtbooking"
    >
      {children as any}
    </StripeProviderNative>
  );
}
