import { describe, expect, it } from 'bun:test';
import { createGoogleCalendarAdapter } from '../adapters/googleCalendar';
import { AppError } from '../domain/errors';
import type { FetchFn } from '../domain/httpClient';
import {
  buildGoogleIosRedirectUri,
  GOOGLE_TOKENS_STORAGE_KEY,
  isGoogleClientIdConfigured,
  isGoogleTokenExpired,
  parseGoogleCalendarEvent,
  parseGoogleCalendarListResponse,
  sanitizeExternalEventId,
  serializeGoogleEventInput,
} from '../domain/googleCalendarHelpers';
import type { GoogleOAuthBroker } from '../ports/calendar';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeSecureStore } from './fakes/fakeSecureStore';

const VALID_CLIENT_ID = '1234567890-abcxyz.apps.googleusercontent.com';

class FakeGoogleOAuthBroker implements GoogleOAuthBroker {
  authorizeCalls = 0;
  refreshCalls = 0;
  revokeCalls = 0;
  nextTokens = {
    accessToken: 'google-access-1',
    refreshToken: 'google-refresh-1',
    expiresAt: Date.now() + 3_600_000,
  };
  refreshedTokens = {
    accessToken: 'google-access-2',
    refreshToken: 'google-refresh-1',
    expiresAt: Date.now() + 3_600_000,
  };
  authorizeError: Error | null = null;
  refreshError: Error | null = null;
  revokeError: Error | null = null;

  async authorize(_clientId: string, _redirectUri: string) {
    this.authorizeCalls += 1;
    if (this.authorizeError) {
      throw this.authorizeError;
    }
    return { ...this.nextTokens };
  }

  async refresh(_clientId: string, refreshToken: string) {
    this.refreshCalls += 1;
    if (this.refreshError) {
      throw this.refreshError;
    }
    return { ...this.refreshedTokens, refreshToken };
  }

  async revoke(_token: string) {
    this.revokeCalls += 1;
    if (this.revokeError) {
      throw this.revokeError;
    }
  }
}

describe('googleCalendarHelpers (TDD)', () => {
  it('construye redirectUri iOS invirtiendo el clientId y usa fallback si no coincide', () => {
    expect(buildGoogleIosRedirectUri('12345-abc.apps.googleusercontent.com')).toBe(
      'com.googleusercontent.apps.12345-abc:/oauthredirect'
    );
    expect(buildGoogleIosRedirectUri('custom-client-id')).toBe('panorama:/oauthredirect');
    expect(buildGoogleIosRedirectUri('')).toBe('panorama:/oauthredirect');
  });

  it('detecta si clientId de Google está configurado', () => {
    expect(isGoogleClientIdConfigured(undefined)).toBe(false);
    expect(isGoogleClientIdConfigured('')).toBe(false);
    expect(
      isGoogleClientIdConfigured('your-google-ios-client-id.apps.googleusercontent.com')
    ).toBe(false);
    expect(isGoogleClientIdConfigured(VALID_CLIENT_ID)).toBe(true);
  });

  it('serializa ExternalCalendarEventInput a payload de Google Calendar v3', () => {
    const withReminder = serializeGoogleEventInput({
      title: 'Meetup Expo',
      notes: 'Sala A',
      location: 'Providencia 123',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T20:00:00.000Z',
      reminderMinutes: 30,
    });
    expect(withReminder).toEqual({
      summary: 'Meetup Expo',
      description: 'Sala A',
      location: 'Providencia 123',
      start: { dateTime: '2026-12-20T18:00:00.000Z' },
      end: { dateTime: '2026-12-20T20:00:00.000Z' },
      reminders: {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: 30 }],
      },
    });

    const withoutReminder = serializeGoogleEventInput({
      title: 'Sin alarma',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T20:00:00.000Z',
    });
    expect(withoutReminder.reminders).toEqual({ useDefault: true });
  });

  it('parsea eventos dateTime y all-day de Google Calendar e ignora cancelados o incompletos', () => {
    const dtEvent = parseGoogleCalendarEvent({
      id: 'g-1',
      status: 'confirmed',
      summary: 'Charla Swift & RN',
      description: 'Auditorium',
      location: 'Santiago',
      start: { dateTime: '2026-12-21T15:00:00.000Z' },
      end: { dateTime: '2026-12-21T17:00:00.000Z' },
    });
    expect(dtEvent).toEqual({
      externalEventId: 'g-1',
      calendarId: 'primary',
      title: 'Charla Swift & RN',
      notes: 'Auditorium',
      location: 'Santiago',
      startsAt: '2026-12-21T15:00:00.000Z',
      endsAt: '2026-12-21T17:00:00.000Z',
    });

    const allDay = parseGoogleCalendarEvent({
      id: 'g-2',
      summary: 'Feriado',
      start: { date: '2026-12-25' },
      end: { date: '2026-12-26' },
    });
    expect(allDay?.startsAt).toBe('2026-12-25T00:00:00.000Z');
    expect(allDay?.endsAt).toBe('2026-12-26T00:00:00.000Z');

    expect(
      parseGoogleCalendarEvent({
        id: 'g-cancelled',
        status: 'cancelled',
        summary: 'Cancelado',
        start: { dateTime: '2026-12-21T15:00:00.000Z' },
        end: { dateTime: '2026-12-21T17:00:00.000Z' },
      })
    ).toBeNull();

    const list = parseGoogleCalendarListResponse({
      items: [
        {
          id: 'g-1',
          summary: 'Válido',
          start: { dateTime: '2026-12-21T15:00:00.000Z' },
          end: { dateTime: '2026-12-21T17:00:00.000Z' },
        },
        { id: 'g-broken', status: 'confirmed' },
      ],
    });
    expect(list).toHaveLength(1);
    expect(() => parseGoogleCalendarListResponse('malformed')).toThrow(AppError);
  });

  it('sanitiza externalEventId contra path traversal (R20) y verifica expiración de token', () => {
    expect(sanitizeExternalEventId('abc_123-XYZ')).toBe('abc_123-XYZ');
    expect(() => sanitizeExternalEventId('../secret')).toThrow(AppError);
    expect(() => sanitizeExternalEventId('a/b')).toThrow(AppError);
    expect(() => sanitizeExternalEventId('a\\b')).toThrow(AppError);
    expect(() => sanitizeExternalEventId('bad\u0000id')).toThrow(AppError);

    expect(isGoogleTokenExpired(10_000, 9_500, 1_000)).toBe(true);
    expect(isGoogleTokenExpired(10_000, 5_000, 1_000)).toBe(false);
  });
});

describe('createGoogleCalendarAdapter (OAuth PKCE + API v3 TDD)', () => {
  it('reporta estado de conexión y protege connect() sin clientId o al cancelar', async () => {
    const secureStore = new FakeSecureStore();
    const oauthBroker = new FakeGoogleOAuthBroker();
    const logger = new FakeLogger();

    const unconfigured = createGoogleCalendarAdapter({
      clientId: '',
      secureStore,
      oauthBroker,
      logger,
    });
    expect(await unconfigured.getConnectionStatus()).toEqual({
      configured: false,
      connected: false,
    });
    await expect(unconfigured.connect()).rejects.toMatchObject({
      code: 'CALENDAR_UNAVAILABLE',
    });

    const adapter = createGoogleCalendarAdapter({
      clientId: VALID_CLIENT_ID,
      secureStore,
      oauthBroker,
      logger,
    });
    expect(await adapter.getConnectionStatus()).toEqual({
      configured: true,
      connected: false,
    });

    oauthBroker.authorizeError = new AppError('GOOGLE_AUTH_CANCELLED');
    await expect(adapter.connect()).rejects.toMatchObject({
      code: 'GOOGLE_AUTH_CANCELLED',
    });

    oauthBroker.authorizeError = null;
    await adapter.connect();
    expect(await adapter.getConnectionStatus()).toEqual({
      configured: true,
      connected: true,
    });
    expect(secureStore.store.has(GOOGLE_TOKENS_STORAGE_KEY)).toBe(true);
  });

  it('disconnect() revoca best-effort y elimina tokens de SecureStore', async () => {
    const secureStore = new FakeSecureStore();
    const oauthBroker = new FakeGoogleOAuthBroker();
    const logger = new FakeLogger();

    const adapter = createGoogleCalendarAdapter({
      clientId: VALID_CLIENT_ID,
      secureStore,
      oauthBroker,
      logger,
    });

    await adapter.connect();
    oauthBroker.revokeError = new Error('Network error during revoke');
    await adapter.disconnect();

    expect(oauthBroker.revokeCalls).toBe(1);
    expect(secureStore.store.has(GOOGLE_TOKENS_STORAGE_KEY)).toBe(false);
    expect(await adapter.getConnectionStatus()).toEqual({
      configured: true,
      connected: false,
    });
  });

  it('crea, actualiza, verifica existencia y lista eventos próximos con Bearer token', async () => {
    const secureStore = new FakeSecureStore();
    const oauthBroker = new FakeGoogleOAuthBroker();
    const logger = new FakeLogger();
    const requests: { url: string; method: string; auth: string | null }[] = [];

    const fetchImpl: FetchFn = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const headers = new Headers(init?.headers);
      requests.push({
        url,
        method: init?.method ?? 'GET',
        auth: headers.get('Authorization'),
      });

      if (url.endsWith('/calendars/primary/events') && init?.method === 'POST') {
        return new Response(JSON.stringify({ id: 'g-created-1' }), { status: 200 });
      }
      if (url.endsWith('/calendars/primary/events/g-created-1') && init?.method === 'PATCH') {
        return new Response(JSON.stringify({ id: 'g-created-1' }), { status: 200 });
      }
      if (url.endsWith('/calendars/primary/events/g-created-1') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify({ id: 'g-created-1', status: 'confirmed' }), {
          status: 200,
        });
      }
      if (url.endsWith('/calendars/primary/events/g-deleted')) {
        return new Response('Not found', { status: 404 });
      }
      if (url.includes('/calendars/primary/events?')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: 'g-up-1',
                status: 'confirmed',
                summary: 'Demo Day',
                description: 'Presentaciones',
                location: 'Sede Central',
                start: { dateTime: '2026-12-23T18:00:00.000Z' },
                end: { dateTime: '2026-12-23T20:00:00.000Z' },
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('Unexpected', { status: 500 });
    };

    const adapter = createGoogleCalendarAdapter({
      clientId: VALID_CLIENT_ID,
      secureStore,
      oauthBroker,
      logger,
      fetchImpl,
    });

    await adapter.connect();

    const created = await adapter.createEvent({
      title: 'Meetup Panorama',
      notes: 'Notas',
      location: 'Providencia',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T20:00:00.000Z',
      reminderMinutes: 15,
    });
    expect(created).toEqual({ externalEventId: 'g-created-1', calendarId: 'primary' });

    const updated = await adapter.updateEvent('g-created-1', {
      title: 'Meetup Panorama v2',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T20:00:00.000Z',
    });
    expect(updated).toEqual({ externalEventId: 'g-created-1', calendarId: 'primary' });

    expect(await adapter.eventExists('g-created-1')).toBe(true);
    expect(await adapter.eventExists('g-deleted')).toBe(false);

    const upcoming = await adapter.listUpcomingEvents(
      '2026-12-20T00:00:00.000Z',
      '2026-12-30T00:00:00.000Z'
    );
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]?.title).toBe('Demo Day');
    expect(requests.every((req) => req.auth === 'Bearer google-access-1')).toBe(true);
  });

  it('refresca token ante 401 y lanza GOOGLE_CALENDAR_UNAUTHORIZED si falla refresh o sin refreshToken', async () => {
    const secureStore = new FakeSecureStore();
    const oauthBroker = new FakeGoogleOAuthBroker();
    const logger = new FakeLogger();

    let callCount = 0;
    const fetchImpl: FetchFn = async (_input, init) => {
      callCount += 1;
      const auth = new Headers(init?.headers).get('Authorization');
      if (auth === 'Bearer google-access-1') {
        return new Response('Unauthorized', { status: 401 });
      }
      return new Response(JSON.stringify({ id: 'g-ok' }), { status: 200 });
    };

    const adapter = createGoogleCalendarAdapter({
      clientId: VALID_CLIENT_ID,
      secureStore,
      oauthBroker,
      logger,
      fetchImpl,
    });

    await adapter.connect();
    const created = await adapter.createEvent({
      title: 'Evento con Refresh',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T20:00:00.000Z',
    });
    expect(created.externalEventId).toBe('g-ok');
    expect(oauthBroker.refreshCalls).toBe(1);
    expect(callCount).toBe(2);

    // Ahora sin refreshToken: debe limpiar SecureStore y lanzar GOOGLE_CALENDAR_UNAUTHORIZED
    await secureStore.setItem(
      GOOGLE_TOKENS_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'google-access-1',
        expiresAt: Date.now() + 60_000,
      })
    );
    await expect(
      adapter.listUpcomingEvents('2026-12-20T00:00:00.000Z', '2026-12-21T00:00:00.000Z')
    ).rejects.toMatchObject({ code: 'GOOGLE_CALENDAR_UNAUTHORIZED' });
    expect(secureStore.store.has(GOOGLE_TOKENS_STORAGE_KEY)).toBe(false);
  });

  it('maneja timeout (NETWORK_TIMEOUT) y cancelación externa (API_ABORTED)', async () => {
    const secureStore = new FakeSecureStore();
    const oauthBroker = new FakeGoogleOAuthBroker();
    const logger = new FakeLogger();

    const slowFetch: FetchFn = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });

    const adapter = createGoogleCalendarAdapter({
      clientId: VALID_CLIENT_ID,
      secureStore,
      oauthBroker,
      logger,
      fetchImpl: slowFetch,
      timeoutMs: 25,
      maxRetries: 0,
    });
    await adapter.connect();

    await expect(
      adapter.listUpcomingEvents('2026-12-20T00:00:00.000Z', '2026-12-21T00:00:00.000Z')
    ).rejects.toMatchObject({ code: 'NETWORK_TIMEOUT' });

    const controller = new AbortController();
    const promise = adapter.listUpcomingEvents(
      '2026-12-20T00:00:00.000Z',
      '2026-12-21T00:00:00.000Z',
      controller.signal
    );
    controller.abort();
    await expect(promise).rejects.toMatchObject({ code: 'API_ABORTED' });
  });
});
