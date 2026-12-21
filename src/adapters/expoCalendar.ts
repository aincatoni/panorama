import * as Calendar from 'expo-calendar';
import { AppError, isAppError } from '../domain/errors';
import type {
  CalendarPort,
  ExternalCalendarEvent,
  ExternalCalendarEventInput,
} from '../ports/calendar';
import type { PermissionStatusResult } from '../types/permissions';

function mapPermission(res: Calendar.PermissionResponse): PermissionStatusResult {
  return {
    granted: res.granted,
    canAskAgain: res.canAskAgain,
  };
}

function toIsoString(value: string | Date): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : value;
}

function assertNativeCalendarAvailable(): void {
  if (
    typeof Calendar.getCalendarPermissions !== 'function' ||
    typeof Calendar.requestCalendarPermissions !== 'function'
  ) {
    throw new AppError(
      'CALENDAR_UNAVAILABLE',
      'El calendario nativo de iOS requiere abrir la app compilada Panorama (no Expo Go).'
    );
  }
}

function isGoogleBackedCalendar(cal: Calendar.ExpoCalendar): boolean {
  const sourceName = (cal.source?.name ?? '').toLowerCase();
  const title = (cal.title ?? '').toLowerCase();
  return (
    sourceName.includes('gmail') ||
    sourceName.includes('google') ||
    title.includes('@gmail.com')
  );
}

async function getWritableCalendar(): Promise<Calendar.ExpoCalendar> {
  let defaultCal: Calendar.ExpoCalendar | null = null;
  try {
    const candidate = Calendar.getDefaultCalendarSync();
    if (candidate?.allowsModifications) {
      defaultCal = candidate;
      if (!isGoogleBackedCalendar(candidate)) {
        return candidate;
      }
    }
  } catch {
    // Fallback to querying calendars list below
  }

  const calendars = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
  const writable = calendars.filter((cal) => cal.allowsModifications);
  const localOrIcloud = writable.find((cal) => !isGoogleBackedCalendar(cal));
  if (localOrIcloud) {
    return localOrIcloud;
  }
  if (defaultCal) {
    return defaultCal;
  }
  if (writable[0]) {
    return writable[0];
  }
  throw new AppError('CALENDAR_UNAVAILABLE');
}

export const expoCalendarAdapter: CalendarPort = {
  provider: 'ios_eventkit',

  async getPermission() {
    assertNativeCalendarAvailable();
    try {
      const res = await Calendar.getCalendarPermissions(false);
      return mapPermission(res);
    } catch (err) {
      if (isAppError(err)) {
        throw err;
      }
      throw new AppError('CALENDAR_UNAVAILABLE', undefined, err);
    }
  },

  async requestPermission() {
    assertNativeCalendarAvailable();
    try {
      const res = await Calendar.requestCalendarPermissions(false);
      return mapPermission(res);
    } catch (err) {
      if (isAppError(err)) {
        throw err;
      }
      throw new AppError('CALENDAR_UNAVAILABLE', undefined, err);
    }
  },

  async createEvent(input: ExternalCalendarEventInput) {
    assertNativeCalendarAvailable();
    const calendar = await getWritableCalendar();
    const created = await calendar.createEvent({
      title: input.title,
      notes: input.notes ?? '',
      location: input.location ?? undefined,
      startDate: new Date(input.startsAt),
      endDate: new Date(input.endsAt),
      alarms:
        input.reminderMinutes && input.reminderMinutes > 0
          ? [{ relativeOffset: -input.reminderMinutes }]
          : [],
    });

    return {
      externalEventId: created.id,
      calendarId: calendar.id,
    };
  },

  async updateEvent(externalEventId: string, input: ExternalCalendarEventInput) {
    assertNativeCalendarAvailable();
    const existing = await Calendar.ExpoCalendarEvent.get(externalEventId);
    await existing.update({
      title: input.title,
      notes: input.notes ?? '',
      location: input.location ?? undefined,
      startDate: new Date(input.startsAt),
      endDate: new Date(input.endsAt),
      alarms:
        input.reminderMinutes && input.reminderMinutes > 0
          ? [{ relativeOffset: -input.reminderMinutes }]
          : [],
    });

    return {
      externalEventId: existing.id,
      calendarId: existing.calendarId,
    };
  },

  async eventExists(externalEventId: string) {
    try {
      const existing = await Calendar.ExpoCalendarEvent.get(externalEventId);
      return Boolean(existing?.id);
    } catch {
      return false;
    }
  },

  async listUpcomingEvents(
    fromIso: string,
    toIso: string
  ): Promise<ExternalCalendarEvent[]> {
    assertNativeCalendarAvailable();
    const calendars = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
    if (calendars.length === 0) {
      return [];
    }

    const events = await Calendar.listEvents(
      calendars,
      new Date(fromIso),
      new Date(toIso)
    );

    return events.map((ev) => ({
      externalEventId: ev.id,
      calendarId: ev.calendarId,
      title: ev.title,
      notes: ev.notes ?? '',
      location: ev.location ?? null,
      startsAt: toIsoString(ev.startDate),
      endsAt: toIsoString(ev.endDate),
    }));
  },
};
