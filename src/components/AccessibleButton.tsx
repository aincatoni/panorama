import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { appContainer } from '../composition';
import { useAppTheme } from '../hooks/useAppTheme';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../theme/spacing';
import { FONT_SCALE_LIMITS, TYPOGRAPHY } from '../theme/typography';

export type AccessibleButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';

export interface AccessibleButtonProps {
  label: string;
  onPress: () => void;
  variant?: AccessibleButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function AccessibleButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: AccessibleButtonProps) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const containerColors: Record<
    AccessibleButtonVariant,
    { bg: string; fg: string; border?: string }
  > = {
    primary: { bg: colors.primary, fg: colors.onPrimary },
    secondary: {
      bg: colors.surfaceElevated,
      fg: colors.link,
      border: colors.border,
    },
    destructive: { bg: colors.destructive, fg: colors.onDestructive },
    ghost: { bg: 'transparent', fg: colors.link },
  };

  const palette = containerColors[variant];

  const handlePress = () => {
    void appContainer.haptics.selection();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border ?? 'transparent',
          borderWidth: palette.border ? 1 : 0,
          opacity: isDisabled ? 0.5 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={palette.fg} /> : null}
          <Text
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
            style={[TYPOGRAPHY.headline, { color: palette.fg, flexShrink: 1, textAlign: 'center' }]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
});
