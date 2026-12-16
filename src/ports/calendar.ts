import type { CalendarProvider } from '../types/event';
import type { PermissionStatusResult } from '../types/permissions';

export interface ExternalCalendarEventInput {
  title: string;
  notes?: string;
  location?: string | null;
  startsAt: string;
  endsAt: string;
  reminderMinutes?: number;
}

export interface ExternalCalendarEvent {
  externalEventId: string;
  calendarId: string;
  title: string;
  notes: string;
  location: string | null;
  startsAt: string;
  endsAt: string;
}

export interface CalendarPort {
  readonly provider: CalendarProvider;
  getPermission(): Promise<PermissionStatusResult>;
  requestPermission(): Promise<PermissionStatusResult>;
  createEvent(
    input: ExternalCalendarEventInput
  ): Promise<{ externalEventId: string; calendarId: string }>;
  updateEvent(
    externalEventId: string,
    input: ExternalCalendarEventInput
  ): Promise<{ externalEventId: string; calendarId: string }>;
  eventExists(externalEventId: string): Promise<boolean>;
  listUpcomingEvents(fromIso: string, toIso: string): Promise<ExternalCalendarEvent[]>;
}
