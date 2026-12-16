import type {
  AttendanceStatus,
  CreateEventInput,
  Event,
  EventListFilter,
  PaginatedEvents,
  UpdateEventInput,
} from '../types/event';

export interface EventsPort {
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
  deleteEvent(eventId: string, organizerId: string): Promise<void>;
  setAttendance(
    eventId: string,
    userId: string,
    status: AttendanceStatus
  ): Promise<Event>;
  listSimilarEvents(
    event: Pick<Event, 'id' | 'category'>,
    currentUserId: string,
    limit?: number,
    signal?: AbortSignal
  ): Promise<Event[]>;
}
