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
    Pay: 0,
    Buy: 1,
    SetUp: 2,
    InStore: 3,
    Donate: 4,
    Checkout: 5,
    Book: 6,
    Subscribe: 7,
    Reload: 8,
    AddMoney: 9,
    TopUp: 10,
    Order: 11,
    Rent: 12,
    Support: 13,
    Contribute: 14,
    Tip: 15,
  },
  ApplePayButtonStyle: {
    White: 0,
    WhiteOutline: 1,
    Black: 2,
    Automatic: 3,
  },
};

interface PlatformPayButtonProps {
  type?: number;
  buttonStyle?: number;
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
