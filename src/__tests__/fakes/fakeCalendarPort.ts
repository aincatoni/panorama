import type {
  CalendarPort,
  ExternalCalendarEvent,
  ExternalCalendarEventInput,
} from '../../ports/calendar';
import type { CalendarProvider } from '../../types/event';
import type { PermissionStatusResult } from '../../types/permissions';

export class FakeCalendarPort implements CalendarPort {
  readonly provider: CalendarProvider;
  permission: PermissionStatusResult = { granted: true, canAskAgain: true };
  events = new Map<string, ExternalCalendarEvent>();
  upcomingEvents: ExternalCalendarEvent[] = [];
  private seq = 1;
  createCount = 0;
  updateCount = 0;

  constructor(provider: CalendarProvider = 'ios_eventkit') {
    this.provider = provider;
  }

  async getPermission(): Promise<PermissionStatusResult> {
    return this.permission;
  }

  async requestPermission(): Promise<PermissionStatusResult> {
    return this.permission;
  }

  async createEvent(
    input: ExternalCalendarEventInput
  ): Promise<{ externalEventId: string; calendarId: string }> {
    this.createCount += 1;
    const externalEventId = `ek-${this.seq++}`;
    const calendarId = 'ios-default-cal';
    this.events.set(externalEventId, {
      externalEventId,
      calendarId,
      title: input.title,
      notes: input.notes ?? '',
      location: input.location ?? null,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    });
    return { externalEventId, calendarId };
  }

  async updateEvent(
    externalEventId: string,
    input: ExternalCalendarEventInput
  ): Promise<{ externalEventId: string; calendarId: string }> {
    this.updateCount += 1;
    const existing = this.events.get(externalEventId);
    const calendarId = existing?.calendarId ?? 'ios-default-cal';
    this.events.set(externalEventId, {
      externalEventId,
      calendarId,
      title: input.title,
      notes: input.notes ?? '',
      location: input.location ?? null,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    });
    return { externalEventId, calendarId };
  }

  async eventExists(externalEventId: string): Promise<boolean> {
    return this.events.has(externalEventId);
  }

  async listUpcomingEvents(
    _fromIso: string,
    _toIso: string
  ): Promise<ExternalCalendarEvent[]> {
    return this.upcomingEvents;
  }
}
