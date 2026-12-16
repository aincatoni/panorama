import { AppError } from '../domain/errors';
import type { EventsPort } from '../ports/events';
import type {
  AttendanceStatus,
  CreateEventInput,
  Event,
  EventCategory,
  EventListFilter,
  EventStatus,
  PaginatedEvents,
  UpdateEventInput,
} from '../types/event';
import { getSupabaseClient } from './supabaseClient';

interface EventRow {
  id: string;
  organizer_id: string;
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  starts_at: string;
  ends_at: string;
  location_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  cover_image_url: string | null;
  capacity: number | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  event_attendances?: { user_id: string; status: AttendanceStatus }[];
}

function mapEventRow(row: EventRow, currentUserId: string): Event {
  const attendances = row.event_attendances ?? [];
  const goingCount = attendances.filter((a) => a.status === 'going').length;
  const mine = attendances.find((a) => a.user_id === currentUserId);

  return {
    id: row.id,
    organizerId: row.organizer_id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    locationName: row.location_name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    coverImageUrl: row.cover_image_url,
    capacity: row.capacity,
    isPublic: row.is_public,
    goingCount,
    userAttendance: mine?.status ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function handleQueryError(error: { message?: string; name?: string } | null): never {
  if (error?.name === 'AbortError' || error?.message?.toLowerCase().includes('abort')) {
    throw new AppError('API_ABORTED', undefined, error);
  }
  throw new AppError('API_SERVER', error?.message, error);
}

const EVENT_SELECT =
  'id, organizer_id, title, description, category, status, starts_at, ends_at, location_name, address, latitude, longitude, cover_image_url, capacity, is_public, created_at, updated_at, event_attendances(user_id, status)';

export const supabaseEventsAdapter: EventsPort = {
  async listEvents(
    filter: EventListFilter,
    currentUserId: string,
    signal?: AbortSignal
  ): Promise<PaginatedEvents> {
    const supabase = getSupabaseClient();
    const page = filter.page ?? 0;
    const pageSize = filter.pageSize ?? 15;
    const from = page * pageSize;
    const to = from + pageSize;

    let query = supabase
      .from('events')
      .select(EVENT_SELECT)
      .order('starts_at', { ascending: true })
      .range(from, to);

    if (filter.category && filter.category !== 'all') {
      query = query.eq('category', filter.category);
    }
    if (filter.status && filter.status !== 'all') {
      query = query.eq('status', filter.status);
    }
    if (filter.organizerId) {
      query = query.eq('organizer_id', filter.organizerId);
    }
    const search = filter.search?.trim();
    if (search) {
      const escaped = search.replaceAll(',', ' ');
      query = query.or(`title.ilike.%${escaped}%,location_name.ilike.%${escaped}%`);
    }
    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;
    if (error) {
      handleQueryError(error);
    }

    const rows = (data ?? []) as EventRow[];
    const hasMore = rows.length > pageSize;
    const sliced = hasMore ? rows.slice(0, pageSize) : rows;

    return {
      items: sliced.map((row) => mapEventRow(row, currentUserId)),
      page,
      pageSize,
      hasMore,
    };
  },

  async getEventById(
    eventId: string,
    currentUserId: string,
    signal?: AbortSignal
  ): Promise<Event> {
    const supabase = getSupabaseClient();
    let query = supabase.from('events').select(EVENT_SELECT).eq('id', eventId);
    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query.single<EventRow>();
    if (error || !data) {
      handleQueryError(error);
    }
    return mapEventRow(data, currentUserId);
  },

  async createEvent(input: CreateEventInput, organizerId: string): Promise<Event> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('events')
      .insert({
        organizer_id: organizerId,
        title: input.title,
        description: input.description ?? '',
        category: input.category,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        location_name: input.locationName ?? null,
        address: input.address ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        cover_image_url: input.coverImageUrl ?? null,
        capacity: input.capacity ?? null,
        is_public: input.isPublic ?? true,
      })
      .select(EVENT_SELECT)
      .single<EventRow>();

    if (error || !data) {
      handleQueryError(error);
    }
    return mapEventRow(data, organizerId);
  },

  async updateEvent(
    eventId: string,
    input: UpdateEventInput,
    organizerId: string
  ): Promise<Event> {
    const supabase = getSupabaseClient();
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.description !== undefined) payload.description = input.description;
    if (input.category !== undefined) payload.category = input.category;
    if (input.status !== undefined) payload.status = input.status;
    if (input.startsAt !== undefined) payload.starts_at = input.startsAt;
    if (input.endsAt !== undefined) payload.ends_at = input.endsAt;
    if (input.locationName !== undefined) payload.location_name = input.locationName;
    if (input.address !== undefined) payload.address = input.address;
    if (input.latitude !== undefined) payload.latitude = input.latitude;
    if (input.longitude !== undefined) payload.longitude = input.longitude;
    if (input.coverImageUrl !== undefined) payload.cover_image_url = input.coverImageUrl;
    if (input.capacity !== undefined) payload.capacity = input.capacity;
    if (input.isPublic !== undefined) payload.is_public = input.isPublic;

    const { data, error } = await supabase
      .from('events')
      .update(payload)
      .eq('id', eventId)
      .eq('organizer_id', organizerId)
      .select(EVENT_SELECT)
      .single<EventRow>();

    if (error || !data) {
      handleQueryError(error);
    }
    return mapEventRow(data, organizerId);
  },

  async deleteEvent(eventId: string, organizerId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', eventId)
      .eq('organizer_id', organizerId);

    if (error) {
      handleQueryError(error);
    }
  },

  async setAttendance(
    eventId: string,
    userId: string,
    status: AttendanceStatus
  ): Promise<Event> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('event_attendances').upsert(
      {
        event_id: eventId,
        user_id: userId,
        status,
      },
      { onConflict: 'event_id,user_id' }
    );

    if (error) {
      handleQueryError(error);
    }
    return this.getEventById(eventId, userId);
  },

  async listSimilarEvents(
    event: Pick<Event, 'id' | 'category'>,
    currentUserId: string,
    limit = 3,
    signal?: AbortSignal
  ): Promise<Event[]> {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('is_public', true)
      .eq('status', 'scheduled')
      .eq('category', event.category)
      .neq('id', event.id)
      .order('starts_at', { ascending: true })
      .limit(limit);

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;
    if (error) {
      handleQueryError(error);
    }

    return ((data ?? []) as EventRow[]).map((row) =>
      mapEventRow(row, currentUserId)
    );
  },
};
