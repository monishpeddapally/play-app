import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Shield } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';

interface PayPalCheckoutModalProps {
  visible: boolean;
  approvalUrl: string | null;
  orderId: string | null;
  amount: number;
  onApproval: (orderId: string) => void;
  onCancel: () => void;
  metadata?: {
    venueName?: string;
    sport?: string;
    date?: string;
    time?: string;
  };
}

export default function PayPalCheckoutModal({
  visible,
  approvalUrl,
  orderId,
  amount,
  onApproval,
  onCancel,
  metadata,
}: PayPalCheckoutModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);

  const handleNavigationStateChange = (navState: { url: string }) => {
    const { url } = navState;
    console.log('PayPal WebView URL:', url);

    if (url.includes('paypal/success') || url.includes('token=')) {
      if (orderId) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onApproval(orderId);
      }
    } else if (url.includes('paypal/cancel')) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onCancel();
    }
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCancel();
  };

  if (Platform.OS === 'web') {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>PayPal Checkout</Text>
            <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
              <X color={Colors.light.text} size={24} />
            </TouchableOpacity>
          </View>

          <View style={styles.webContent}>
            {metadata && (
              <View style={styles.orderSummary}>
                <Text style={styles.summaryTitle}>Order Summary</Text>
                {metadata.venueName && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Venue</Text>
                    <Text style={styles.summaryValue}>{metadata.venueName}</Text>
                  </View>
                )}
                {metadata.sport && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Sport</Text>
                    <Text style={styles.summaryValue}>{metadata.sport}</Text>
                  </View>
                )}
                {metadata.date && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Date</Text>
                    <Text style={styles.summaryValue}>{metadata.date}</Text>
                  </View>
                )}
                {metadata.time && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Time</Text>
                    <Text style={styles.summaryValue}>{metadata.time}</Text>
                  </View>
                )}
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>${amount.toFixed(2)}</Text>
                </View>
              </View>
            )}

            <View style={styles.paypalInfo}>
              <View style={styles.paypalLogo}>
                <Text style={styles.paypalText}>Pay</Text>
                <Text style={styles.palText}>Pal</Text>
              </View>
              <Text style={styles.redirectText}>
                Click the button below to complete your payment securely with PayPal
              </Text>
              
              {approvalUrl && (
                <TouchableOpacity
                  style={styles.paypalButton}
                  onPress={() => {
                    if (approvalUrl) {
                      window.open(approvalUrl, '_blank');
                      setTimeout(() => {
                        if (orderId) {
                          onApproval(orderId);
                        }
                      }, 3000);
                    }
                  }}
                >
                  <Text style={styles.paypalButtonText}>Pay with PayPal</Text>
                </TouchableOpacity>
              )}

              <View style={styles.secureNote}>
                <Shield color={Colors.light.secondaryText} size={14} />
                <Text style={styles.secureNoteText}>
                  Secure payment powered by PayPal
                </Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>PayPal Checkout</Text>
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <X color={Colors.light.text} size={24} />
          </TouchableOpacity>
        </View>

        <View style={styles.webviewContainer}>
          {isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={Colors.light.primary} />
              <Text style={styles.loadingText}>Loading PayPal...</Text>
            </View>
          )}
          
          {approvalUrl && (
            <WebView
              ref={webViewRef}
              source={{ uri: approvalUrl }}
              style={styles.webview}
              onLoadStart={() => setIsLoading(true)}
              onLoadEnd={() => setIsLoading(false)}
              onNavigationStateChange={handleNavigationStateChange}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={true}
              scalesPageToFit={true}
              sharedCookiesEnabled={true}
              thirdPartyCookiesEnabled={true}
            />
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.secureNote}>
            <Shield color={Colors.light.secondaryText} size={14} />
            <Text style={styles.secureNoteText}>
              Secure payment powered by PayPal
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.light.text,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webviewContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    backgroundColor: Colors.light.card,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secureNoteText: {
    fontSize: 12,
    color: Colors.light.secondaryText,
  },
  webContent: {
    flex: 1,
    padding: 20,
  },
  orderSummary: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.light.text,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  totalRow: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.light.text,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.light.primary,
  },
  paypalInfo: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  paypalLogo: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  paypalText: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#003087',
  },
  palText: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#009cde',
  },
  redirectText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  paypalButton: {
    backgroundColor: '#0070ba',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 24,
    marginBottom: 24,
  },
  paypalButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
});
