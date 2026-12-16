import { assertCanConfirmGoing, assertEventOwner } from '../domain/eventRules';
import {
  buildCoverStoragePath,
  validateCapacity,
  validateDateRange,
  validateEventDescription,
  validateEventInput,
  validateEventTitle,
} from '../domain/validators';
import type { EventsPort } from '../ports/events';
import type { LoggerPort } from '../ports/logger';
import type { StoragePort } from '../ports/storage';
import type {
  AttendanceStatus,
  CreateEventInput,
  Event,
  EventListFilter,
  PaginatedEvents,
  UpdateEventInput,
} from '../types/event';

export interface EventsServiceDeps {
  eventsPort: EventsPort;
  storagePort: StoragePort;
  logger: LoggerPort;
}

export interface EventsService {
  listEvents(
    filter: EventListFilter,
    currentUserId: string,
    signal?: AbortSignal
  ): Promise<PaginatedEvents>;
  getEventById(
    eventId: string,
    currentUserId: string,
    signal?: AbortSignal
  ): Promise<Event>;
  createEvent(input: CreateEventInput, organizerId: string): Promise<Event>;
  updateEvent(
    eventId: string,
    input: UpdateEventInput,
    organizerId: string
  ): Promise<Event>;
  cancelEvent(eventId: string, organizerId: string): Promise<Event>;
  deleteEvent(eventId: string, organizerId: string): Promise<void>;
  setAttendance(
    eventId: string,
    userId: string,
    status: AttendanceStatus
  ): Promise<Event>;
  getSimilarEvents(
    event: Pick<Event, 'id' | 'category'>,
    currentUserId: string,
    signal?: AbortSignal
  ): Promise<Event[]>;
  uploadCover(
    eventId: string,
    organizerId: string,
    localUri: string
  ): Promise<Event>;
}

export function createEventsService(deps: EventsServiceDeps): EventsService {
  return {
    listEvents(filter, currentUserId, signal) {
      return deps.eventsPort.listEvents(filter, currentUserId, signal);
    },

    getEventById(eventId, currentUserId, signal) {
      return deps.eventsPort.getEventById(eventId, currentUserId, signal);
    },

    async createEvent(input, organizerId) {
      const validated = validateEventInput(input);
      const created = await deps.eventsPort.createEvent(validated, organizerId);
      deps.logger.log('info', 'events', 'Evento creado', { eventId: created.id });
      return created;
    },

    async updateEvent(eventId, input, organizerId) {
      const existing = await deps.eventsPort.getEventById(eventId, organizerId);
      assertEventOwner(existing, organizerId);

      const sanitized: UpdateEventInput = { ...input };
      if (input.title !== undefined) {
        sanitized.title = validateEventTitle(input.title);
      }
      if (input.description !== undefined) {
        sanitized.description = validateEventDescription(input.description);
      }
      if (input.startsAt !== undefined || input.endsAt !== undefined) {
        const range = validateDateRange(
          input.startsAt ?? existing.startsAt,
          input.endsAt ?? existing.endsAt
        );
        sanitized.startsAt = range.startsAt;
        sanitized.endsAt = range.endsAt;
      }
      if (input.capacity !== undefined) {
        sanitized.capacity = validateCapacity(input.capacity);
      }

      return deps.eventsPort.updateEvent(eventId, sanitized, organizerId);
    },

    async cancelEvent(eventId, organizerId) {
      const existing = await deps.eventsPort.getEventById(eventId, organizerId);
      assertEventOwner(existing, organizerId);
      const updated = await deps.eventsPort.updateEvent(
        eventId,
        { status: 'cancelled' },
        organizerId
      );
      deps.logger.log('info', 'events', 'Evento cancelado', { eventId });
      return updated;
    },

    async deleteEvent(eventId, organizerId) {
      const existing = await deps.eventsPort.getEventById(eventId, organizerId);
      assertEventOwner(existing, organizerId);
      await deps.eventsPort.deleteEvent(eventId, organizerId);
      deps.logger.log('info', 'events', 'Evento eliminado', { eventId });
    },

    async setAttendance(eventId, userId, status) {
      const existing = await deps.eventsPort.getEventById(eventId, userId);
      if (status === 'going') {
        assertCanConfirmGoing(existing);
      }
      return deps.eventsPort.setAttendance(eventId, userId, status);
    },

    getSimilarEvents(event, currentUserId, signal) {
      return deps.eventsPort.listSimilarEvents(event, currentUserId, 3, signal);
    },

    async uploadCover(eventId, organizerId, localUri) {
      const existing = await deps.eventsPort.getEventById(eventId, organizerId);
      assertEventOwner(existing, organizerId);
      const path = buildCoverStoragePath(organizerId, eventId);
      const coverImageUrl = await deps.storagePort.uploadEventCover({
        path,
        localUri,
        contentType: 'image/jpeg',
      });
      return deps.eventsPort.updateEvent(eventId, { coverImageUrl }, organizerId);
    },
  };
}
