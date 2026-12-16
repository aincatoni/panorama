import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { RADIUS, SPACING } from '../theme/spacing';
import { TYPOGRAPHY } from '../theme/typography';
import { AccessibleButton } from './AccessibleButton';

export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  const { colors, isDark } = useAppTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Ionicons name={icon} size={44} color={colors.link} />
      <Text style={[TYPOGRAPHY.title3, styles.centered, { color: colors.textPrimary }]}>
        {title}
      </Text>
      <Text
        style={[
          TYPOGRAPHY.subheadline,
          styles.centered,
          { color: colors.textSecondary },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <AccessibleButton
          label={actionLabel}
          onPress={onAction}
          style={styles.cta}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm + 4,
    marginVertical: SPACING.md,
  },
  centered: {
    textAlign: 'center',
  },
  cta: {
    marginTop: SPACING.xs,
  },
});
