import { AppError } from '../../domain/errors';
import { computeUpdatedGoingCount, filterSimilarEvents } from '../../domain/eventRules';
import type { EventsPort } from '../../ports/events';
import type {
  AttendanceStatus,
  CreateEventInput,
  Event,
  EventListFilter,
  PaginatedEvents,
  UpdateEventInput,
} from '../../types/event';

export class FakeEventsPort implements EventsPort {
  private events = new Map<string, Event>();
  private attendances = new Map<string, AttendanceStatus>();
  private counter = 0;

  seedEvent(event: Event): void {
    this.events.set(event.id, event);
  }

  private attendanceKey(eventId: string, userId: string): string {
    return `${eventId}:${userId}`;
  }

  private hydrate(event: Event, currentUserId: string): Event {
    const userAttendance =
      this.attendances.get(this.attendanceKey(event.id, currentUserId)) ??
      event.userAttendance;
    return { ...event, userAttendance };
  }

  async listEvents(
    filter: EventListFilter,
    currentUserId: string
  ): Promise<PaginatedEvents> {
    const page = filter.page ?? 0;
    const pageSize = filter.pageSize ?? 15;
    const search = filter.search?.trim().toLowerCase() ?? '';

    const filtered = Array.from(this.events.values())
      .filter((evt) => evt.isPublic || evt.organizerId === currentUserId)
      .filter((evt) =>
        filter.category && filter.category !== 'all'
          ? evt.category === filter.category
          : true
      )
      .filter((evt) =>
        filter.status && filter.status !== 'all'
          ? evt.status === filter.status
          : true
      )
      .filter((evt) =>
        filter.organizerId ? evt.organizerId === filter.organizerId : true
      )
      .filter((evt) =>
        search
          ? evt.title.toLowerCase().includes(search) ||
            (evt.locationName ?? '').toLowerCase().includes(search)
          : true
      )
      .map((evt) => this.hydrate(evt, currentUserId));

    const start = page * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return {
      items,
      page,
      pageSize,
      hasMore: start + pageSize < filtered.length,
    };
  }

  async getEventById(eventId: string, currentUserId: string): Promise<Event> {
    const found = this.events.get(eventId);
    if (!found || (!found.isPublic && found.organizerId !== currentUserId)) {
      throw new AppError('API_VALIDATION', 'Evento no encontrado.');
    }
    return this.hydrate(found, currentUserId);
  }

  async createEvent(input: CreateEventInput, organizerId: string): Promise<Event> {
    this.counter += 1;
    const now = new Date().toISOString();
    const created: Event = {
      id: `evt-${this.counter}`,
      organizerId,
      title: input.title,
      description: input.description ?? '',
      category: input.category,
      status: 'scheduled',
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      locationName: input.locationName ?? null,
      address: input.address ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      coverImageUrl: input.coverImageUrl ?? null,
      capacity: input.capacity ?? null,
      isPublic: input.isPublic ?? true,
      goingCount: 0,
      userAttendance: null,
      createdAt: now,
      updatedAt: now,
    };
    this.events.set(created.id, created);
    return created;
  }

  async updateEvent(
    eventId: string,
    input: UpdateEventInput,
    organizerId: string
  ): Promise<Event> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new AppError('API_VALIDATION', 'Evento no encontrado.');
    }
    if (existing.organizerId !== organizerId) {
      throw new AppError('FORBIDDEN_OWNER_ONLY');
    }
    const updated: Event = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.events.set(eventId, updated);
    return this.hydrate(updated, organizerId);
  }

  async deleteEvent(eventId: string, organizerId: string): Promise<void> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new AppError('API_VALIDATION', 'Evento no encontrado.');
    }
    if (existing.organizerId !== organizerId) {
      throw new AppError('FORBIDDEN_OWNER_ONLY');
    }
    this.events.delete(eventId);
  }

  async setAttendance(
    eventId: string,
    userId: string,
    status: AttendanceStatus
  ): Promise<Event> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new AppError('API_VALIDATION', 'Evento no encontrado.');
    }
    const key = this.attendanceKey(eventId, userId);
    const prev = this.attendances.get(key) ?? existing.userAttendance;
    const nextCount = computeUpdatedGoingCount(existing.goingCount, prev, status);
    this.attendances.set(key, status);
    const updated: Event = {
      ...existing,
      goingCount: nextCount,
      userAttendance: status,
      updatedAt: new Date().toISOString(),
    };
    this.events.set(eventId, updated);
    return updated;
  }

  async listSimilarEvents(
    event: Pick<Event, 'id' | 'category'>,
    currentUserId: string,
    limit = 3
  ): Promise<Event[]> {
    const all = Array.from(this.events.values()).map((item) =>
      this.hydrate(item, currentUserId)
    );
    return filterSimilarEvents(all, event, limit);
  }
}
