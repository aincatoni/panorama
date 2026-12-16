import * as Haptics from 'expo-haptics';
import type { HapticsPort } from '../ports/haptics';

const IMPACT_MAP = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
} as const;

const NOTIFY_MAP = {
  success: Haptics.NotificationFeedbackType.Success,
  warning: Haptics.NotificationFeedbackType.Warning,
  error: Haptics.NotificationFeedbackType.Error,
} as const;

export const expoHapticsAdapter: HapticsPort = {
  async selection() {
    try {
      await Haptics.selectionAsync();
    } catch {
      // No-op if haptics unsupported
    }
  },

  async impact(style = 'light') {
    try {
      await Haptics.impactAsync(IMPACT_MAP[style]);
    } catch {
      // No-op if haptics unsupported
    }
  },

  async notify(type) {
    try {
      await Haptics.notificationAsync(NOTIFY_MAP[type]);
    } catch {
      // No-op if haptics unsupported
    }
  },
};
