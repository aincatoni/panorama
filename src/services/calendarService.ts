import { AppError } from '../domain/errors';
import { validateDateRange, validateEventTitle } from '../domain/validators';
import type {
  CalendarPort,
  ExternalCalendarEvent,
  ExternalCalendarEventInput,
} from '../ports/calendar';
import type { KeyValueStorePort } from '../ports/keyValueStore';
import type { LoggerPort } from '../ports/logger';
import type { CalendarLink, Event } from '../types/event';
import type { PermissionStatusResult } from '../types/permissions';
import type { EventsService } from './eventsService';

export interface CalendarServiceDeps {
  calendarPort: CalendarPort;
  keyValueStore: KeyValueStorePort;
  eventsService: EventsService;
  logger: LoggerPort;
  now?: () => string;
}

export interface ExportCalendarResult {
  action: 'created' | 'updated';
  link: CalendarLink;
}

export interface CalendarService {
  getPermissionStatus(): Promise<PermissionStatusResult>;
  getLinks(userId: string): Promise<CalendarLink[]>;
  exportEvent(
    event: Event,
    userId: string,
    reminderMinutes?: number,
    signal?: AbortSignal
  ): Promise<ExportCalendarResult>;
  syncIfLinked(
    event: Event,
    userId: string,
    reminderMinutes?: number,
    signal?: AbortSignal
  ): Promise<ExportCalendarResult | null>;
  listUpcomingExternalEvents(
    fromIso: string,
    toIso: string,
    signal?: AbortSignal
  ): Promise<ExternalCalendarEvent[]>;
  importExternalEvent(
    externalEvent: ExternalCalendarEvent,
    userId: string
  ): Promise<Event>;
}

function linksStorageKey(userId: string): string {
  return `calendar_links_v1:${userId}`;
}

export function createCalendarService(deps: CalendarServiceDeps): CalendarService {
  const getNowIso = deps.now ?? (() => new Date().toISOString());

  async function ensurePermission(): Promise<void> {
    const current = await deps.calendarPort.getPermission();
    if (current.granted) {
      return;
    }
    const requested = await deps.calendarPort.requestPermission();
    if (requested.granted) {
      return;
    }
    throw new AppError(
      requested.canAskAgain ? 'PERMISSION_DENIED' : 'PERMISSION_BLOCKED'
    );
  }

  async function readLinks(userId: string): Promise<CalendarLink[]> {
    const raw = await deps.keyValueStore.getItem(linksStorageKey(userId));
    if (!raw) {
      return [];
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CalendarLink[]) : [];
    } catch {
      return [];
    }
  }

  async function writeLinks(userId: string, links: CalendarLink[]): Promise<void> {
    await deps.keyValueStore.setItem(linksStorageKey(userId), JSON.stringify(links));
  }

  async function upsertLink(userId: string, link: CalendarLink): Promise<void> {
    const links = await readLinks(userId);
    const filtered = links.filter(
      (item) => !(item.provider === link.provider && item.eventId === link.eventId)
    );
    filtered.push(link);
    await writeLinks(userId, filtered);
  }

  return {
    getPermissionStatus() {
      return deps.calendarPort.getPermission();
    },

    getLinks(userId) {
      return readLinks(userId);
    },

    async exportEvent(event, userId, reminderMinutes = 30, signal) {
      await ensurePermission();

      const input: ExternalCalendarEventInput = {
        title: event.title,
        notes: event.description,
        location: event.address ?? event.locationName ?? null,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        reminderMinutes,
      };

      const links = await readLinks(userId);
      const existingLink = links.find(
        (item) =>
          item.provider === deps.calendarPort.provider && item.eventId === event.id
      );

      if (existingLink) {
        const stillExists = await deps.calendarPort.eventExists(
          existingLink.externalEventId,
          signal
        );
        if (stillExists) {
          const updated = await deps.calendarPort.updateEvent(
            existingLink.externalEventId,
            input,
            signal
          );
          const nextLink: CalendarLink = {
            provider: deps.calendarPort.provider,
            eventId: event.id,
            externalEventId: updated.externalEventId,
            calendarId: updated.calendarId,
            syncedAt: getNowIso(),
          };
          await upsertLink(userId, nextLink);
          deps.logger.log('info', 'calendar', 'Evento actualizado en calendario', {
            eventId: event.id,
          });
          return { action: 'updated', link: nextLink };
        }
      }

      const created = await deps.calendarPort.createEvent(input, signal);
      const nextLink: CalendarLink = {
        provider: deps.calendarPort.provider,
        eventId: event.id,
        externalEventId: created.externalEventId,
        calendarId: created.calendarId,
        syncedAt: getNowIso(),
      };
      await upsertLink(userId, nextLink);
      deps.logger.log('info', 'calendar', 'Evento exportado a calendario', {
        eventId: event.id,
      });
      return { action: 'created', link: nextLink };
    },

    async syncIfLinked(event, userId, reminderMinutes = 30, signal) {
      const links = await readLinks(userId);
      const existingLink = links.find(
        (item) =>
          item.provider === deps.calendarPort.provider && item.eventId === event.id
      );
      if (!existingLink) {
        return null;
      }

      const permission = await deps.calendarPort.getPermission();
      if (!permission.granted) {
        deps.logger.log(
          'warn',
          'calendar',
          'Permiso de calendario no concedido al resincronizar evento editado',
          { eventId: event.id, provider: deps.calendarPort.provider }
        );
        return null;
      }

      return this.exportEvent(event, userId, reminderMinutes, signal);
    },

    async listUpcomingExternalEvents(fromIso, toIso, signal) {
      await ensurePermission();
      return deps.calendarPort.listUpcomingEvents(fromIso, toIso, signal);
    },

    async importExternalEvent(externalEvent, userId) {
      const title = validateEventTitle(externalEvent.title);
      const { startsAt, endsAt } = validateDateRange(
        externalEvent.startsAt,
        externalEvent.endsAt
      );

      const links = await readLinks(userId);
      const alreadyLinked = links.some(
        (item) =>
          item.provider === deps.calendarPort.provider &&
          item.externalEventId === externalEvent.externalEventId
      );
      if (alreadyLinked) {
        throw new AppError(
          'API_VALIDATION',
          'Este evento del calendario ya fue importado a Panorama.'
        );
      }

      const created = await deps.eventsService.createEvent(
        {
          title,
          description: externalEvent.notes.slice(0, 500),
          category: 'other',
          startsAt,
          endsAt,
          locationName: externalEvent.location,
          address: externalEvent.location,
          isPublic: false,
        },
        userId
      );

      await upsertLink(userId, {
        provider: deps.calendarPort.provider,
        eventId: created.id,
        externalEventId: externalEvent.externalEventId,
        calendarId: externalEvent.calendarId,
        syncedAt: getNowIso(),
      });

      deps.logger.log('info', 'calendar', 'Evento importado desde calendario', {
        eventId: created.id,
      });
      return created;
    },
  };
}
