import { useMutation, useQueryClient } from '@tanstack/react-query';
import { appContainer } from '../composition';
import type { CreateEventInput, UpdateEventInput } from '../types/event';
import { useAuth } from './useAuth';
import { calendarQueryKeys } from './useCalendar';
import { eventQueryKeys } from './useEvents';

export function useEventMutations() {
  const queryClient = useQueryClient();
  const { session, profile } = useAuth();
  const userId = session?.userId ?? '';
  const reminderMinutes = profile?.defaultReminderMinutes ?? 30;

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });

  const createMutation = useMutation({
    mutationFn: (input: CreateEventInput) =>
      appContainer.eventsService.createEvent(input, userId),
    onSuccess: invalidateAll,
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      eventId,
      input,
    }: {
      eventId: string;
      input: UpdateEventInput;
    }) => {
      const updated = await appContainer.eventsService.updateEvent(
        eventId,
        input,
        userId
      );
      const syncResults = await Promise.allSettled([
        appContainer.calendarService.syncIfLinked(updated, userId, reminderMinutes),
        appContainer.googleCalendarService.syncIfLinked(
          updated,
          userId,
          reminderMinutes
        ),
      ]);
      if (syncResults.some((result) => result.status === 'rejected')) {
        appContainer.logger.log(
          'warn',
          'calendar',
          'Error al resincronizar calendario tras editar panorama',
          { eventId }
        );
      }
      return updated;
    },
    onSuccess: () => {
      void invalidateAll();
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.links(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.upcoming(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.googleUpcoming(userId),
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (eventId: string) =>
      appContainer.eventsService.cancelEvent(eventId, userId),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (eventId: string) =>
      appContainer.eventsService.deleteEvent(eventId, userId),
    onSuccess: invalidateAll,
  });

  const uploadCoverMutation = useMutation({
    mutationFn: ({ eventId, localUri }: { eventId: string; localUri: string }) =>
      appContainer.eventsService.uploadCover(eventId, userId, localUri),
    onSuccess: invalidateAll,
  });

  return {
    createMutation,
    updateMutation,
    cancelMutation,
    deleteMutation,
    uploadCoverMutation,
  };
}
