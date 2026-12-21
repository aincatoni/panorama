import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '../../components/EmptyState';
import { EventCard } from '../../components/EventCard';
import { SkeletonList } from '../../components/SkeletonList';
import { TEST_IDS } from '../../constants/testIds';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import { useEventsInfiniteQuery } from '../../hooks/useEvents';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, TYPOGRAPHY } from '../../theme/typography';
import type { Event } from '../../types/event';

type MyEventsTab = 'organized' | 'attending';

export default function MyEventsScreen() {
  const { colors, isDark, fontScale } = useAppTheme();
  const { session } = useAuth();
  const router = useRouter();
  const [segment, setSegment] = useState<MyEventsTab>('organized');

  const query = useEventsInfiniteQuery(
    segment === 'organized'
      ? { organizerId: session?.userId, status: 'all' }
      : { status: 'scheduled' }
  );

  const items = useMemo<Event[]>(() => {
    const all = query.data?.pages.flatMap((page) => page.items) ?? [];
    if (segment === 'organized') {
      return all;
    }
    return all.filter(
      (ev) => ev.userAttendance === 'going' || ev.userAttendance === 'interested'
    );
  }, [query.data, segment]);

  return (
    <View key={`fs-${fontScale}`} style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        testID={TEST_IDS.myEvents.list}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={colors.link}
          />
        }
        ListHeaderComponent={
          <View
            style={[
              styles.segmentedControl,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Pressable
              onPress={() => setSegment('organized')}
              testID={TEST_IDS.myEvents.segmentOrganized}
              accessibilityRole="tab"
              accessibilityState={{ selected: segment === 'organized' }}
              accessibilityLabel="Organizados por mí"
              style={[
                styles.segmentButton,
                segment === 'organized' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
                style={[
                  TYPOGRAPHY.subheadline,
                  {
                    color:
                      segment === 'organized' ? colors.onPrimary : colors.textPrimary,
                    fontWeight: '600',
                  },
                ]}
              >
                Organizados
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSegment('attending')}
              testID={TEST_IDS.myEvents.segmentAttending}
              accessibilityRole="tab"
              accessibilityState={{ selected: segment === 'attending' }}
              accessibilityLabel="Panoramas a los que asistiré"
              style={[
                styles.segmentButton,
                segment === 'attending' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
                style={[
                  TYPOGRAPHY.subheadline,
                  {
                    color:
                      segment === 'attending' ? colors.onPrimary : colors.textPrimary,
                    fontWeight: '600',
                  },
                ]}
              >
                Asistiré
              </Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => router.push(`/event/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <SkeletonList count={2} />
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title={
                segment === 'organized'
                  ? 'Aún no organizas panoramas'
                  : 'Sin asistencias confirmadas'
              }
              description={
                segment === 'organized'
                  ? 'Crea tu primer panorama para invitar a otras personas.'
                  : 'Explora los panoramas disponibles y confirma tu asistencia.'
              }
              actionLabel={
                segment === 'organized'
                  ? 'Crear mi primer panorama'
                  : 'Explorar panoramas'
              }
              onAction={() =>
                router.push(segment === 'organized' ? '/event/form' : '/(tabs)')
              }
              testID={TEST_IDS.myEvents.emptyState}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: SPACING.md,
  },
});
