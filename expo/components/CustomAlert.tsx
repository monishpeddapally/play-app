import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Colors from '@/constants/colors';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  border: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: Colors.light.primary,
  red: '#FF453A',
};

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message?: string;
  buttons?: AlertButton[];
  onDismiss?: () => void;
}

export default function CustomAlert({
  visible,
  title,
  message,
  buttons = [{ text: 'OK', style: 'default' }],
  onDismiss,
}: CustomAlertProps) {
  const handlePress = (button: AlertButton) => {
    button.onPress?.();
    onDismiss?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.alertBox}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.buttonRow}>
            {buttons.map((btn, i) => {
              const isDestructive = btn.style === 'destructive';
              const isCancel = btn.style === 'cancel';
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.button,
                    isCancel && styles.cancelButton,
                    isDestructive && styles.destructiveButton,
                    !isCancel && !isDestructive && styles.defaultButton,
                    buttons.length === 1 && { flex: 1 },
                  ]}
                  onPress={() => handlePress(btn)}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      isCancel && styles.cancelButtonText,
                      isDestructive && styles.destructiveButtonText,
                      !isCancel && !isDestructive && styles.defaultButtonText,
                    ]}
                  >
                    {btn.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Internal: renders the alert based on current state. Declared outside the
// hook so its component identity is stable — React won't unmount/remount the
// underlying Modal every time the parent screen re-renders.
function AlertRenderer({
  state,
  onDismiss,
}: {
  state: { visible: boolean; title: string; message?: string; buttons?: AlertButton[] };
  onDismiss: () => void;
}) {
  return (
    <CustomAlert
      visible={state.visible}
      title={state.title}
      message={state.message}
      buttons={state.buttons}
      onDismiss={onDismiss}
    />
  );
}

// Helper hook to use CustomAlert imperatively.
//
// IMPORTANT: AlertComponent below is bound to AlertRenderer (a module-level
// component). Previously we returned an inline arrow function, which gave
// the component a new identity on every render. When a parent screen
// re-rendered (e.g. after a successful mutation invalidated a query), React
// treated old and new AlertComponent as different component types and
// fully unmounted/remounted the underlying Modal — producing a visible
// "flash" that made Add Friend and similar confirmations appear to do
// nothing.
export function useCustomAlert() {
  const [alertState, setAlertState] = React.useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons?: AlertButton[];
  }>({ visible: false, title: '' });

  const showAlert = React.useCallback(
    (title: string, message?: string, buttons?: AlertButton[]) => {
      setAlertState({
        visible: true,
        title,
        message,
        buttons: buttons || [{ text: 'OK', style: 'default' }],
      });
    },
    []
  );

  const dismissAlert = React.useCallback(() => {
    setAlertState((prev) => ({ ...prev, visible: false }));
  }, []);

  // Bind AlertRenderer with current state; AlertRenderer itself is a stable
  // component type (defined at module scope), so only its props change —
  // the Modal stays mounted across re-renders.
  const AlertComponent = () => (
    <AlertRenderer state={alertState} onDismiss={dismissAlert} />
  );

  return { showAlert, dismissAlert, AlertComponent };
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  alertBox: {
    width: Math.min(width - 60, 320),
    backgroundColor: DARK.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: DARK.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: DARK.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    fontWeight: '400',
    color: DARK.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  defaultButton: {
    backgroundColor: DARK.green,
  },
  cancelButton: {
    backgroundColor: DARK.border,
  },
  destructiveButton: {
    backgroundColor: DARK.red + '20',
    borderWidth: 1,
    borderColor: DARK.red + '40',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  defaultButtonText: {
    color: '#FFFFFF',
  },
  cancelButtonText: {
    color: DARK.secondaryText,
  },
  destructiveButtonText: {
    color: DARK.red,
  },
});
