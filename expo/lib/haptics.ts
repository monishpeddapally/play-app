import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Safe haptics wrapper — silently fails on web/unsupported platforms
export const safeHaptics = {
  impact: (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS === 'web') return;
    try { Haptics.impactAsync(style).catch(() => {}); } catch {}
  },
  notification: (type: Haptics.NotificationFeedbackType) => {
    if (Platform.OS === 'web') return;
    try { Haptics.notificationAsync(type).catch(() => {}); } catch {}
  },
};

export { Haptics };
