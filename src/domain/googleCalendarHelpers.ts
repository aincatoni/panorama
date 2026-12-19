import type { ExternalCalendarEvent, ExternalCalendarEventInput } from '../ports/calendar';
import { AppError } from './errors';

export const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
export const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
export const GOOGLE_TOKENS_STORAGE_KEY = 'panorama_google_calendar_tokens_v1';

export const GOOGLE_OAUTH_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
} as const;

export interface GoogleOAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

export interface GoogleCalendarEventPayload {
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime: string };
  end: { dateTime: string };
  reminders:
    | {
        useDefault: false;
        overrides: [{ method: 'popup'; minutes: number }];
      }
    | { useDefault: true };
}

interface RawGoogleDateTime {
  dateTime?: unknown;
  date?: unknown;
}

interface RawGoogleEvent {
  id?: unknown;
  status?: unknown;
  summary?: unknown;
  description?: unknown;
  location?: unknown;
  start?: RawGoogleDateTime;
  end?: RawGoogleDateTime;
}

export function buildGoogleIosRedirectUri(clientId: string): string {
  const trimmed = clientId.trim();
  const suffix = '.apps.googleusercontent.com';
  if (trimmed.endsWith(suffix) && trimmed.length > suffix.length) {
    const prefix = trimmed.slice(0, -suffix.length);
    return `com.googleusercontent.apps.${prefix}:/oauthredirect`;
  }
  return 'panorama:/oauthredirect';
}

export function isGoogleClientIdConfigured(clientId?: string | null): boolean {
  if (!clientId) {
    return false;
  }
  const trimmed = clientId.trim();
  if (!trimmed || trimmed.startsWith('your-')) {
    return false;
  }
  return true;
}

export function serializeGoogleEventInput(
  input: ExternalCalendarEventInput
): GoogleCalendarEventPayload {
  const payload: GoogleCalendarEventPayload = {
    summary: input.title,
    start: { dateTime: input.startsAt },
    end: { dateTime: input.endsAt },
    reminders:
      input.reminderMinutes && input.reminderMinutes > 0
        ? {
            useDefault: false,
            overrides: [{ method: 'popup', minutes: input.reminderMinutes }],
          }
        : { useDefault: true },
  };

  if (input.notes !== undefined) {
    payload.description = input.notes;
  }
  if (input.location) {
    payload.location = input.location;
  }

  return payload;
}

function parseGoogleDateField(raw?: RawGoogleDateTime): string | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  if (typeof raw.dateTime === 'string' && raw.dateTime.trim().length > 0) {
    const ms = Date.parse(raw.dateTime);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }
  if (typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)) {
    const ms = Date.parse(`${raw.date}T00:00:00.000Z`);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }
  return null;
}

export function parseGoogleCalendarEvent(raw: unknown): ExternalCalendarEvent | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const ev = raw as RawGoogleEvent;
  if (ev.status === 'cancelled') {
    return null;
  }
  if (typeof ev.id !== 'string' || ev.id.trim().length === 0) {
    return null;
  }
  if (typeof ev.summary !== 'string' || ev.summary.trim().length === 0) {
    return null;
  }

  const startsAt = parseGoogleDateField(ev.start);
  const endsAt = parseGoogleDateField(ev.end);
  if (!startsAt || !endsAt) {
    return null;
  }

  return {
    externalEventId: ev.id,
    calendarId: 'primary',
    title: ev.summary,
    notes: typeof ev.description === 'string' ? ev.description : '',
    location: typeof ev.location === 'string' && ev.location.trim().length > 0 ? ev.location : null,
    startsAt,
    endsAt,
  };
}

export function parseGoogleCalendarListResponse(payload: unknown): ExternalCalendarEvent[] {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('API_SERVER');
  }
  const items = (payload as { items?: unknown }).items;
  if (items === undefined) {
    return [];
  }
  if (!Array.isArray(items)) {
    throw new AppError('API_SERVER');
  }

  const parsed: ExternalCalendarEvent[] = [];
  for (const item of items) {
    const event = parseGoogleCalendarEvent(item);
    if (event) {
      parsed.push(event);
    }
  }
  return parsed;
}

export function isGoogleTokenExpired(
  expiresAt: number,
  nowMs = Date.now(),
  bufferMs = 60_000
): boolean {
  return expiresAt <= nowMs + bufferMs;
}

export function sanitizeExternalEventId(externalEventId: string): string {
  const trimmed = externalEventId.trim();
  if (
    !trimmed ||
    trimmed.includes('..') ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed) ||
    !/^[A-Za-z0-9_-]+$/.test(trimmed)
  ) {
    throw new AppError('API_VALIDATION', 'Identificador de evento externo inválido.');
  }
  return trimmed;
}
