import { AppError, isAppError } from '../domain/errors';
import {
  buildGoogleIosRedirectUri,
  GOOGLE_CALENDAR_API_BASE,
  GOOGLE_TOKENS_STORAGE_KEY,
  isGoogleClientIdConfigured,
  isGoogleTokenExpired,
  parseGoogleCalendarListResponse,
  sanitizeExternalEventId,
  serializeGoogleEventInput,
  type GoogleOAuthTokens,
} from '../domain/googleCalendarHelpers';
import { fetchJsonWithResilience, type FetchFn } from '../domain/httpClient';
import type {
  ExternalCalendarEvent,
  ExternalCalendarEventInput,
  GoogleCalendarAdapter,
  GoogleOAuthBroker,
} from '../ports/calendar';
import type { LoggerPort } from '../ports/logger';
import type { SecureStorePort } from '../ports/secureStore';

export interface GoogleCalendarAdapterDeps {
  clientId?: string;
  secureStore: SecureStorePort;
  oauthBroker: GoogleOAuthBroker;
  logger: LoggerPort;
  fetchImpl?: FetchFn;
  timeoutMs?: number;
  maxRetries?: number;
  nowMs?: () => number;
}

export function createGoogleCalendarAdapter(
  deps: GoogleCalendarAdapterDeps
): GoogleCalendarAdapter {
  const clientId = deps.clientId?.trim() ?? '';
  const nowMs = deps.nowMs ?? (() => Date.now());

  async function readTokens(): Promise<GoogleOAuthTokens | null> {
    const raw = await deps.secureStore.getItem(GOOGLE_TOKENS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<GoogleOAuthTokens>;
      if (
        typeof parsed.accessToken === 'string' &&
        parsed.accessToken.length > 0 &&
        typeof parsed.expiresAt === 'number'
      ) {
        return {
          accessToken: parsed.accessToken,
          refreshToken:
            typeof parsed.refreshToken === 'string' && parsed.refreshToken.length > 0
              ? parsed.refreshToken
              : undefined,
          expiresAt: parsed.expiresAt,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async function writeTokens(tokens: GoogleOAuthTokens): Promise<void> {
    await deps.secureStore.setItem(GOOGLE_TOKENS_STORAGE_KEY, JSON.stringify(tokens));
  }

  async function clearTokens(): Promise<void> {
    await deps.secureStore.deleteItem(GOOGLE_TOKENS_STORAGE_KEY);
  }

  async function refreshTokens(current: GoogleOAuthTokens): Promise<GoogleOAuthTokens> {
    if (!current.refreshToken || !isGoogleClientIdConfigured(clientId)) {
      await clearTokens();
      throw new AppError('GOOGLE_CALENDAR_UNAUTHORIZED');
    }
    try {
      const refreshed = await deps.oauthBroker.refresh(clientId, current.refreshToken);
      const nextTokens: GoogleOAuthTokens = {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken ?? current.refreshToken,
        expiresAt: refreshed.expiresAt,
      };
      await writeTokens(nextTokens);
      return nextTokens;
    } catch (err) {
      await clearTokens();
      throw new AppError('GOOGLE_CALENDAR_UNAUTHORIZED', undefined, err);
    }
  }

  async function requestGoogleJson<T>(
    path: string,
    accessToken: string,
    options: {
      method?: 'GET' | 'POST' | 'PATCH';
      body?: string;
      signal?: AbortSignal;
    } = {}
  ): Promise<T> {
    return fetchJsonWithResilience<T>(`${GOOGLE_CALENDAR_API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body,
      signal: options.signal,
      timeoutMs: deps.timeoutMs,
      maxRetries: deps.maxRetries,
      fetchImpl: deps.fetchImpl,
    });
  }

  async function withAuthorizedFetch<T>(
    fn: (accessToken: string) => Promise<T>
  ): Promise<T> {
    let tokens = await readTokens();
    if (!tokens) {
      throw new AppError('GOOGLE_CALENDAR_UNAUTHORIZED');
    }

    if (isGoogleTokenExpired(tokens.expiresAt, nowMs())) {
      tokens = await refreshTokens(tokens);
    }

    try {
      return await fn(tokens.accessToken);
    } catch (err) {
      if (isAppError(err) && err.code === 'AUTH_EXPIRED') {
        const refreshed = await refreshTokens(tokens);
        try {
          return await fn(refreshed.accessToken);
        } catch (retryErr) {
          if (isAppError(retryErr) && retryErr.code === 'AUTH_EXPIRED') {
            await clearTokens();
            throw new AppError('GOOGLE_CALENDAR_UNAUTHORIZED', undefined, retryErr);
          }
          throw retryErr;
        }
      }
      throw err;
    }
  }

  return {
    provider: 'google_calendar',

    async getConnectionStatus() {
      const configured = isGoogleClientIdConfigured(clientId);
      const tokens = await readTokens();
      return {
        configured,
        connected: Boolean(tokens),
      };
    },

    async connect() {
      if (!isGoogleClientIdConfigured(clientId)) {
        throw new AppError(
          'CALENDAR_UNAVAILABLE',
          'Configura EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID en .env para conectar Google Calendar.'
        );
      }
      const redirectUri = buildGoogleIosRedirectUri(clientId);
      const tokens = await deps.oauthBroker.authorize(clientId, redirectUri);
      await writeTokens(tokens);
      deps.logger.log('info', 'google_calendar', 'Cuenta de Google Calendar conectada');
    },

    async disconnect() {
      const tokens = await readTokens();
      if (tokens) {
        try {
          await deps.oauthBroker.revoke(tokens.accessToken);
        } catch {
          // Best-effort revocation
        }
      }
      await clearTokens();
      deps.logger.log('info', 'google_calendar', 'Cuenta de Google Calendar desconectada');
    },

    async getPermission() {
      const tokens = await readTokens();
      return {
        granted: Boolean(tokens),
        canAskAgain: true,
      };
    },

    async requestPermission() {
      await this.connect();
      return {
        granted: true,
        canAskAgain: true,
      };
    },

    async createEvent(input: ExternalCalendarEventInput, signal?: AbortSignal) {
      const payload = serializeGoogleEventInput(input);
      const created = await withAuthorizedFetch<{ id?: unknown }>((accessToken) =>
        requestGoogleJson('/calendars/primary/events', accessToken, {
          method: 'POST',
          body: JSON.stringify(payload),
          signal,
        })
      );

      if (typeof created.id !== 'string' || !created.id) {
        throw new AppError('API_SERVER');
      }

      return {
        externalEventId: created.id,
        calendarId: 'primary',
      };
    },

    async updateEvent(
      externalEventId: string,
      input: ExternalCalendarEventInput,
      signal?: AbortSignal
    ) {
      const safeId = sanitizeExternalEventId(externalEventId);
      const payload = serializeGoogleEventInput(input);
      const updated = await withAuthorizedFetch<{ id?: unknown }>((accessToken) =>
        requestGoogleJson(
          `/calendars/primary/events/${encodeURIComponent(safeId)}`,
          accessToken,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
            signal,
          }
        )
      );

      return {
        externalEventId: typeof updated.id === 'string' && updated.id ? updated.id : safeId,
        calendarId: 'primary',
      };
    },

    async eventExists(externalEventId: string, signal?: AbortSignal) {
      const safeId = sanitizeExternalEventId(externalEventId);
      try {
        const res = await withAuthorizedFetch<{ status?: unknown }>((accessToken) =>
          requestGoogleJson(
            `/calendars/primary/events/${encodeURIComponent(safeId)}`,
            accessToken,
            { method: 'GET', signal }
          )
        );
        return res.status !== 'cancelled';
      } catch (err) {
        if (isAppError(err) && err.code === 'API_VALIDATION') {
          const status = (err.cause as { status?: number } | undefined)?.status;
          if (status === 404 || status === 410) {
            return false;
          }
        }
        throw err;
      }
    },

    async listUpcomingEvents(
      fromIso: string,
      toIso: string,
      signal?: AbortSignal
    ): Promise<ExternalCalendarEvent[]> {
      const params = new URLSearchParams({
        timeMin: fromIso,
        timeMax: toIso,
        singleEvents: 'true',
        orderBy: 'startTime',
      });
      const payload = await withAuthorizedFetch<unknown>((accessToken) =>
        requestGoogleJson(`/calendars/primary/events?${params.toString()}`, accessToken, {
          method: 'GET',
          signal,
        })
      );
      return parseGoogleCalendarListResponse(payload);
    },
  };
}
