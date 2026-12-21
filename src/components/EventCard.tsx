import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatEventCardDate } from '../domain/dateFormat';
import { formatAttendeesCount } from '../domain/eventRules';
import { useAppTheme } from '../hooks/useAppTheme';
import { CATEGORY_META, getCategoryStyle } from '../theme/categories';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../theme/spacing';
import { FONT_SCALE_LIMITS, TYPOGRAPHY } from '../theme/typography';
import type { Event } from '../types/event';
import { CategoryChip } from './CategoryChip';

export interface EventCardProps {
  event: Event;
  onPress: () => void;
  testID?: string;
}

export function EventCard({ event, onPress, testID }: EventCardProps) {
  const { scheme, isDark, colors } = useAppTheme();
  const categoryMeta = CATEGORY_META[event.category];
  const categoryStyle = getCategoryStyle(event.category, scheme);
  const formattedDate = formatEventCardDate(event.startsAt);
  const placeText = event.locationName ?? event.address ?? 'Ubicación por confirmar';
  const rsvpLabel =
    event.userAttendance === 'going'
      ? `Voy · ${event.goingCount}`
      : formatAttendeesCount(event.goingCount);

  const voiceOverSummary = [
    event.title,
    categoryMeta.label,
    formattedDate,
    placeText,
    event.status === 'cancelled' ? 'Cancelado' : rsvpLabel,
  ].join(', ');

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={voiceOverSummary}
      accessibilityHint="Toca dos veces para ver el detalle del panorama"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          opacity: pressed ? 0.9 : 1,
        },
        !isDark && styles.lightShadow,
      ]}
    >
      {event.coverImageUrl ? (
        <Image
          source={{ uri: event.coverImageUrl }}
          style={styles.cover}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View
          style={[
            styles.cover,
            styles.bannerFallback,
            { backgroundColor: categoryStyle.bannerBg },
          ]}
        >
          <Ionicons
            name={categoryMeta.icon}
            size={40}
            color={categoryStyle.bannerText}
          />
          <Text style={[TYPOGRAPHY.footnote, { color: categoryStyle.bannerText }]}>
            {categoryMeta.label}
          </Text>
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.topRow}>
          <CategoryChip category={event.category} compact />
          <View style={styles.badgesRight}>
            {event.status === 'cancelled' ? (
              <Text
                maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
                style={[TYPOGRAPHY.footnote, { color: colors.destructiveText, fontWeight: '600' }]}
              >
                Cancelado
              </Text>
            ) : (
              <Text
                maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
                style={[
                  TYPOGRAPHY.footnote,
                  {
                    color:
                      event.userAttendance === 'going'
                        ? colors.successText
                        : colors.textSecondary,
                    fontWeight: '600',
                  },
                ]}
              >
                {event.userAttendance === 'going' ? `✓ ${rsvpLabel}` : rsvpLabel}
              </Text>
            )}
          </View>
        </View>

        <Text
          maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
          style={[TYPOGRAPHY.footnote, { color: colors.link, fontWeight: '600' }]}
        >
          {formattedDate}
        </Text>

        <Text
          maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
          style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}
          numberOfLines={3}
        >
          {event.title}
        </Text>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
          <Text
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
            style={[TYPOGRAPHY.subheadline, { color: colors.textSecondary, flex: 1 }]}
            numberOfLines={2}
          >
            {placeText}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    minHeight: MIN_TOUCH_TARGET,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  bannerFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  body: {
    padding: SPACING.md,
    gap: SPACING.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  badgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: SPACING.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
});
