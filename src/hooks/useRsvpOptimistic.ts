import {
  type InfiniteData,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { appContainer } from '../composition';
import { computeUpdatedGoingCount } from '../domain/eventRules';
import type { AttendanceStatus, Event, PaginatedEvents } from '../types/event';
import { useAuth } from './useAuth';
import { eventQueryKeys } from './useEvents';

interface OptimisticContext {
  previousDetail?: Event;
  previousLists: [readonly unknown[], InfiniteData<PaginatedEvents> | undefined][];
}

export function useRsvpOptimistic(eventId: string) {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useMutation({
    mutationFn: (status: AttendanceStatus) =>
      appContainer.eventsService.setAttendance(eventId, userId, status),

    onMutate: async (nextStatus): Promise<OptimisticContext> => {
      const detailKey = eventQueryKeys.detail(eventId, userId);
      await queryClient.cancelQueries({ queryKey: eventQueryKeys.all });

      const previousDetail = queryClient.getQueryData<Event>(detailKey);
      const previousLists = queryClient.getQueriesData<
        InfiniteData<PaginatedEvents>
      >({
        queryKey: eventQueryKeys.lists(),
      });

      const applyOptimistic = (event: Event): Event => {
        if (event.id !== eventId) {
          return event;
        }
        return {
          ...event,
          goingCount: computeUpdatedGoingCount(
            event.goingCount,
            event.userAttendance,
            nextStatus
          ),
          userAttendance: nextStatus,
        };
      };

      if (previousDetail) {
        queryClient.setQueryData<Event>(detailKey, applyOptimistic(previousDetail));
      }

      for (const [key, data] of previousLists) {
        if (!data) {
          continue;
        }
        queryClient.setQueryData<InfiniteData<PaginatedEvents>>(key, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map(applyOptimistic),
          })),
        });
      }

      return { previousDetail, previousLists };
    },

    onError: (_err, _nextStatus, context) => {
      if (!context) {
        return;
      }
      if (context.previousDetail) {
        queryClient.setQueryData(
          eventQueryKeys.detail(eventId, userId),
          context.previousDetail
        );
      }
      for (const [key, data] of context.previousLists) {
        queryClient.setQueryData(key, data);
      }
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}
