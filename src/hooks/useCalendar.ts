import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appContainer } from '../composition';
import type { ExternalCalendarEvent } from '../ports/calendar';
import type { Event } from '../types/event';
import { useAuth } from './useAuth';
import { eventQueryKeys } from './useEvents';

export const calendarQueryKeys = {
  all: ['calendar'] as const,
  links: (userId: string) => [...calendarQueryKeys.all, 'links', userId] as const,
  upcoming: (userId: string) => [...calendarQueryKeys.all, 'upcoming', userId] as const,
  googleStatus: (userId: string) =>
    [...calendarQueryKeys.all, 'googleStatus', userId] as const,
  googleUpcoming: (userId: string) =>
    [...calendarQueryKeys.all, 'googleUpcoming', userId] as const,
};

export function useCalendarLinksQuery() {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: calendarQueryKeys.links(userId),
    enabled: Boolean(userId),
    queryFn: () => appContainer.calendarService.getLinks(userId),
  });
}

export function useUpcomingExternalEventsQuery(enabled: boolean) {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: calendarQueryKeys.upcoming(userId),
    enabled: Boolean(userId && enabled),
    retry: false,
    queryFn: () => {
      const from = new Date();
      const to = new Date(from.getTime() + 30 * 24 * 60 * 60 * 1000);
      return appContainer.calendarService.listUpcomingExternalEvents(
        from.toISOString(),
        to.toISOString()
      );
    },
  });
}

export function useExportEventToCalendarMutation() {
  const queryClient = useQueryClient();
  const { session, profile } = useAuth();
  const userId = session?.userId ?? '';
  const reminderMinutes = profile?.defaultReminderMinutes ?? 30;

  return useMutation({
    mutationFn: (event: Event) =>
      appContainer.calendarService.exportEvent(event, userId, reminderMinutes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: calendarQueryKeys.links(userId) });
    },
  });
}

export function useImportExternalEventMutation() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useMutation({
    mutationFn: (externalEvent: ExternalCalendarEvent) =>
      appContainer.calendarService.importExternalEvent(externalEvent, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: calendarQueryKeys.links(userId) });
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}

export function useGoogleCalendarStatusQuery() {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: calendarQueryKeys.googleStatus(userId),
    enabled: Boolean(userId),
    queryFn: () => appContainer.googleCalendarAdapter.getConnectionStatus(),
  });
}

export function useConnectGoogleCalendarMutation() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useMutation({
    mutationFn: () => appContainer.googleCalendarAdapter.connect(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.googleStatus(userId),
      });
    },
  });
}

export function useDisconnectGoogleCalendarMutation() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useMutation({
    mutationFn: () => appContainer.googleCalendarAdapter.disconnect(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.googleStatus(userId),
      });
      void queryClient.removeQueries({
        queryKey: calendarQueryKeys.googleUpcoming(userId),
      });
    },
  });
}

export function useUpcomingGoogleEventsQuery(enabled: boolean) {
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useQuery({
    queryKey: calendarQueryKeys.googleUpcoming(userId),
    enabled: Boolean(userId && enabled),
    retry: false,
    queryFn: ({ signal }) => {
      const from = new Date();
      const to = new Date(from.getTime() + 30 * 24 * 60 * 60 * 1000);
      return appContainer.googleCalendarService.listUpcomingExternalEvents(
        from.toISOString(),
        to.toISOString(),
        signal
      );
    },
  });
}

export function useExportEventToGoogleCalendarMutation() {
  const queryClient = useQueryClient();
  const { session, profile } = useAuth();
  const userId = session?.userId ?? '';
  const reminderMinutes = profile?.defaultReminderMinutes ?? 30;

  return useMutation({
    mutationFn: (event: Event) =>
      appContainer.googleCalendarService.exportEvent(event, userId, reminderMinutes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: calendarQueryKeys.links(userId) });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: calendarQueryKeys.googleStatus(userId),
      });
    },
  });
}

export function useImportGoogleEventMutation() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  return useMutation({
    mutationFn: (externalEvent: ExternalCalendarEvent) =>
      appContainer.googleCalendarService.importExternalEvent(externalEvent, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: calendarQueryKeys.links(userId) });
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}
