import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { CATEGORY_META, getCategoryStyle } from '../theme/categories';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../theme/spacing';
import { FONT_SCALE_LIMITS, TYPOGRAPHY } from '../theme/typography';
import type { EventCategory } from '../types/event';

export interface CategoryChipProps {
  category: EventCategory | 'all';
  selected?: boolean;
  onPress?: () => void;
  compact?: boolean;
  testID?: string;
}

export function CategoryChip({
  category,
  selected = false,
  onPress,
  compact = false,
  testID,
}: CategoryChipProps) {
  const { scheme, colors } = useAppTheme();

  const label = category === 'all' ? 'Todos' : CATEGORY_META[category].label;
  const iconName: keyof typeof Ionicons.glyphMap =
    category === 'all' ? 'apps-outline' : CATEGORY_META[category].icon;

  const styleColors =
    category === 'all'
      ? {
          bg: selected ? colors.primary : colors.surface,
          fg: selected ? colors.onPrimary : colors.textPrimary,
          border: selected ? colors.primary : colors.border,
        }
      : (() => {
          const catColors = getCategoryStyle(category, scheme);
          return {
            bg: selected ? colors.primary : catColors.chipBg,
            fg: selected ? colors.onPrimary : catColors.chipText,
            border: selected ? colors.primary : 'transparent',
          };
        })();

  const content = (
    <View
      style={[
        styles.chip,
        compact ? styles.compactChip : styles.interactiveChip,
        {
          backgroundColor: styleColors.bg,
          borderColor: styleColors.border,
          borderWidth: styleColors.border === 'transparent' ? 0 : 1,
        },
      ]}
    >
      <Ionicons name={iconName} size={compact ? 14 : 16} color={styleColors.fg} />
      <Text
        maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
        style={[
          compact ? TYPOGRAPHY.footnote : TYPOGRAPHY.subheadline,
          styles.label,
          { color: styleColors.fg },
        ]}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Categoría ${label}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    gap: SPACING.xs,
  },
  interactiveChip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  compactChip: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
  },
  label: {
    fontWeight: '600',
    flexShrink: 1,
  },
});
