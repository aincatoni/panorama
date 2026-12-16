export type EventCategory =
  | 'tech'
  | 'music'
  | 'sports'
  | 'community'
  | 'study'
  | 'other';

export type EventStatus = 'scheduled' | 'cancelled' | 'completed';

export type AttendanceStatus = 'going' | 'interested' | 'not_going';

export interface EventLocation {
  latitude: number;
  longitude: number;
  locationName: string | null;
  address: string | null;
}

export interface Event {
  id: string;
  organizerId: string;
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  locationName: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  coverImageUrl: string | null;
  capacity: number | null;
  isPublic: boolean;
  goingCount: number;
  userAttendance: AttendanceStatus | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventAttendance {
  id: string;
  eventId: string;
  userId: string;
  status: AttendanceStatus;
  updatedAt: string;
}

export interface CreateEventInput {
  title: string;
  description?: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  locationName?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  coverImageUrl?: string | null;
  capacity?: number | null;
  isPublic?: boolean;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  category?: EventCategory;
  status?: EventStatus;
  startsAt?: string;
  endsAt?: string;
  locationName?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  coverImageUrl?: string | null;
  capacity?: number | null;
  isPublic?: boolean;
}

export interface EventListFilter {
  search?: string;
  category?: EventCategory | 'all';
  status?: EventStatus | 'all';
  organizerId?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedEvents {
  items: Event[];
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export type CalendarProvider = 'ios_eventkit' | 'google_calendar';

export interface CalendarLink {
  provider: CalendarProvider;
  eventId: string;
  externalEventId: string;
  calendarId: string;
  syncedAt: string;
}
