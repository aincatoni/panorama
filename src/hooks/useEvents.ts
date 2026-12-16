import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { appContainer } from '../composition';
import type { Event, EventListFilter } from '../types/event';
import { useAuth } from './useAuth';
import { useDebouncedValue } from './useDebouncedValue';

export const EVENTS_PAGE_SIZE = 15;

export const eventQueryKeys = {
  all: ['events'] as const,
  lists: () => [...eventQueryKeys.all, 'list'] as const,
  list: (filter: Omit<EventListFilter, 'page' | 'pageSize'>, userId: string) =>
    [...eventQueryKeys.lists(), userId, filter] as const,
  detail: (eventId: string, userId: string) =>
    [...eventQueryKeys.all, 'detail', userId, eventId] as const,
  similar: (eventId: string, category: string, userId: string) =>
    [...eventQueryKeys.all, 'similar', userId, eventId, category] as const,
};

export function useEventsInfiniteQuery(
  filter: Omit<EventListFilter, 'page' | 'pageSize'>
) {
  const { session } = useAuth();
  const userId = session?.userId ?? '';
  const debouncedSearch = useDebouncedValue(filter.search ?? '', 300);

  const normalizedFilter: Omit<EventListFilter, 'page' | 'pageSize'> = {
    ...filter,
    search: debouncedSearch,
  };

  return useInfiniteQuery({
    queryKey: eventQueryKeys.list(normalizedFilter, userId),
    enabled: Boolean(userId),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      appContainer.eventsService.listEvents(
        {
          ...normalizedFilter,
          page: pageParam,
          pageSize: EVENTS_PAGE_SIZE,
        },
        userId,
        signal
      ),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  });
}

export function useEventDetailQuery(eventId: string) {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: eventQueryKeys.detail(eventId, userId),
    enabled: Boolean(userId && eventId),
    queryFn: ({ signal }) =>
      appContainer.eventsService.getEventById(eventId, userId, signal),
  });
}

export function useSimilarEventsQuery(event: Pick<Event, 'id' | 'category'> | undefined) {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: eventQueryKeys.similar(event?.id ?? '', event?.category ?? '', userId),
    enabled: Boolean(userId && event?.id && event?.category),
    queryFn: ({ signal }) => {
      if (!event) {
        return Promise.resolve([]);
      }
      return appContainer.eventsService.getSimilarEvents(event, userId, signal);
    },
  });
}
