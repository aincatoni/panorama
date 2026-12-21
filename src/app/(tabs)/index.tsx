import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { CategoryChip } from '../../components/CategoryChip';
import { EmptyState } from '../../components/EmptyState';
import { EventCard } from '../../components/EventCard';
import { SkeletonList } from '../../components/SkeletonList';
import { TEST_IDS } from '../../constants/testIds';
import { getErrorMessage } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useEventsInfiniteQuery } from '../../hooks/useEvents';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE } from '../../theme/typography';
import type { Event, EventCategory } from '../../types/event';

const CATEGORY_FILTER_OPTIONS: {
  key: EventCategory | 'all';
  testID: string;
}[] = [
  { key: 'all', testID: TEST_IDS.explore.categoryChipAll },
  { key: 'tech', testID: TEST_IDS.explore.categoryChipTech },
  { key: 'music', testID: TEST_IDS.explore.categoryChipMusic },
  { key: 'sports', testID: TEST_IDS.explore.categoryChipSports },
  { key: 'community', testID: TEST_IDS.explore.categoryChipCommunity },
  { key: 'study', testID: TEST_IDS.explore.categoryChipStudy },
  { key: 'other', testID: TEST_IDS.explore.categoryChipOther },
];

export default function ExploreScreen() {
  const { colors, fontScale } = useAppTheme();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');

  const query = useEventsInfiniteQuery({
    search,
    category: selectedCategory,
    status: 'scheduled',
  });

  const events = useMemo<Event[]>(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );

  return (
    <View key={`fs-${fontScale}`} style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        testID={TEST_IDS.explore.eventsList}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={colors.link}
          />
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            void query.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar panoramas o lugares..."
                placeholderTextColor={colors.textSecondary}
                returnKeyType="search"
                clearButtonMode="never"
                testID={TEST_IDS.explore.searchInput}
                accessibilityLabel="Buscar panoramas o lugares"
                maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
                style={[styles.searchInput, INPUT_TEXT_STYLE, { color: colors.textPrimary }]}
              />
              {search.length > 0 ? (
                <Pressable
                  onPress={() => setSearch('')}
                  testID={TEST_IDS.explore.clearSearchButton}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                  style={styles.clearButton}
                >
                  <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {CATEGORY_FILTER_OPTIONS.map((item) => (
                <CategoryChip
                  key={item.key}
                  category={item.key}
                  selected={selectedCategory === item.key}
                  onPress={() => setSelectedCategory(item.key)}
                  testID={item.testID}
                />
              ))}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => router.push(`/event/${item.id}`)}
            testID={`event-card-${item.id}`}
          />
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <SkeletonList count={3} />
          ) : query.isError ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="No pudimos cargar los panoramas"
              description={getErrorMessage(query.error)}
              actionLabel="Reintentar"
              onAction={() => {
                void query.refetch();
              }}
              testID={TEST_IDS.explore.emptyState}
            />
          ) : (
            <EmptyState
              icon="compass-outline"
              title="No encontramos panoramas con esos filtros"
              description="Prueba otra búsqueda o crea un nuevo panorama para la comunidad."
              actionLabel="Crear panorama"
              onAction={() => router.push('/event/form')}
              testID={TEST_IDS.explore.emptyState}
            />
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? <SkeletonList count={1} /> : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  headerBlock: {
    gap: SPACING.sm + 4,
    marginBottom: SPACING.md,
  },
  searchBar: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm + 4,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: SPACING.sm,
  },
  clearButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  separator: {
    height: SPACING.md,
  },
});
