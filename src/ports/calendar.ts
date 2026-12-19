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
    input: ExternalCalendarEventInput,
    signal?: AbortSignal
  ): Promise<{ externalEventId: string; calendarId: string }>;
  updateEvent(
    externalEventId: string,
    input: ExternalCalendarEventInput,
    signal?: AbortSignal
  ): Promise<{ externalEventId: string; calendarId: string }>;
  eventExists(externalEventId: string, signal?: AbortSignal): Promise<boolean>;
  listUpcomingEvents(
    fromIso: string,
    toIso: string,
    signal?: AbortSignal
  ): Promise<ExternalCalendarEvent[]>;
}

export interface GoogleCalendarConnectionStatus {
  configured: boolean;
  connected: boolean;
}

export interface GoogleOAuthBroker {
  authorize(
    clientId: string,
    redirectUri: string
  ): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
  }>;
  refresh(
    clientId: string,
    refreshToken: string
  ): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
  }>;
  revoke(token: string): Promise<void>;
}

export interface GoogleCalendarAdapter extends CalendarPort {
  getConnectionStatus(): Promise<GoogleCalendarConnectionStatus>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
}
