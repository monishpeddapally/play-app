import { View, Text, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';

interface CardDetails {
  complete: boolean;
}

interface PaymentIntentResult {
  error?: { message: string };
  paymentIntent?: { id: string };
}

export function useStripe() {
  return {
    confirmPayment: async (
      clientSecret: string,
      data: any
    ): Promise<PaymentIntentResult> => {
      return {
        error: { message: 'Stripe payment is only supported on native devices' },
      };
    },
  };
}

export function usePlatformPay() {
  return {
    isPlatformPaySupported: false,
    confirmPlatformPayPayment: async (_clientSecret: string, _params: any) => ({
      error: { message: 'Apple Pay is only supported on native devices' },
    }),
  };
}

export const PlatformPay = {
  ApplePayButtonType: {
    Pay: 'pay',
    Book: 'book',
    Checkout: 'checkout',
    InStore: 'inStore',
  },
  ApplePayButtonStyle: {
    Black: 'black',
    White: 'white',
    WhiteOutline: 'whiteOutline',
  },
};

interface PlatformPayButtonProps {
  type?: string;
  appearance?: string;
  borderRadius?: number;
  style?: any;
  onPress?: () => void;
}

export function PlatformPayButton(props: PlatformPayButtonProps) {
  return null;
}

interface CardFieldProps {
  postalCodeEnabled?: boolean;
  placeholders?: any;
  cardStyle?: any;
  style?: any;
  onCardChange?: (cardDetails: CardDetails) => void;
}

export function CardField(props: CardFieldProps) {
  return (
    <View style={[styles.cardFieldPlaceholder, props.style]}>
      <Text style={styles.placeholderText}>
        Card payments are only available on mobile devices
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardFieldPlaceholder: {
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 50,
  },
  placeholderText: {
    color: Colors.light.secondaryText,
    fontSize: 14,
    textAlign: 'center',
  },
});
