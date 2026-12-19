import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createGoogleCalendarAdapter } from '../adapters/googleCalendar';
import { AppError } from '../domain/errors';
import { GOOGLE_TOKENS_STORAGE_KEY } from '../domain/googleCalendarHelpers';
import { redactSensitiveData } from '../domain/redact';
import {
  assertHttpsUrl,
  buildCoverStoragePath,
  validateEventInput,
} from '../domain/validators';
import { createAuthService } from '../services/authService';
import { createEventsService } from '../services/eventsService';
import { createMediaService } from '../services/mediaService';
import { FakeAuthPort } from './fakes/fakeAuthPort';
import { FakeEventsPort } from './fakes/fakeEventsPort';
import { FakeKeyValueStore } from './fakes/fakeKeyValueStore';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeMediaPort } from './fakes/fakeMediaPort';
import { FakeSecureStore } from './fakes/fakeSecureStore';
import { FakeStoragePort } from './fakes/fakeStoragePort';

const REPO_ROOT = join(import.meta.dir, '..', '..');
const SRC_DIR = join(REPO_ROOT, 'src');

function collectFiles(dir: string, ignoreSubdirs: string[] = []): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      if (!ignoreSubdirs.includes(entry)) {
        results.push(...collectFiles(fullPath, ignoreSubdirs));
      }
      continue;
    }
    if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Suite de Seguridad TDD (SEC-01..08)', () => {
  it('SEC-01: sin service_role, client_secret ni JWTs hardcodeados en src/ y app.json (R1, R5)', () => {
    const files = collectFiles(SRC_DIR, ['__tests__']);
    files.push(join(REPO_ROOT, 'app.json'));

    const jwtPattern = /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/;

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const rel = relative(REPO_ROOT, file);
      expect(content.includes('service_role'), `${rel} contiene service_role`).toBe(false);
      if (rel !== 'src/domain/redact.ts') {
        expect(content.includes('client_secret'), `${rel} contiene client_secret`).toBe(false);
      }
      expect(content.includes('sb_secret_'), `${rel} contiene sb_secret_`).toBe(false);
      expect(jwtPattern.test(content), `${rel} contiene JWT hardcodeado`).toBe(false);
    }
  });

  it('SEC-02: sesión JWT solo en SecureStore, nunca en AsyncStorage (R1)', async () => {
    const authPort = new FakeAuthPort();
    const secureStore = new FakeSecureStore();
    const keyValueStore = new FakeKeyValueStore();
    const logger = new FakeLogger();

    const authService = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    await authService.signUp({
      email: 'seguro@panorama.cl',
      password: 'Password123',
      displayName: 'Usuario Seguro',
    });

    expect(secureStore.store.size).toBe(1);
    expect(keyValueStore.store.size).toBe(0);

    await authService.signIn({
      email: 'seguro@panorama.cl',
      password: 'Password123',
    });

    expect(secureStore.store.size).toBe(1);
    expect(keyValueStore.store.size).toBe(0);

    const googleAdapter = createGoogleCalendarAdapter({
      clientId: '12345-sec.apps.googleusercontent.com',
      secureStore,
      logger,
      oauthBroker: {
        async authorize() {
          return {
            accessToken: 'oauth-sec-token',
            refreshToken: 'oauth-sec-refresh',
            expiresAt: Date.now() + 3_600_000,
          };
        },
        async refresh(_c, refreshToken) {
          return {
            accessToken: 'oauth-sec-token-2',
            refreshToken,
            expiresAt: Date.now() + 3_600_000,
          };
        },
        async revoke() {},
      },
    });
    await googleAdapter.connect();

    expect(secureStore.store.has(GOOGLE_TOKENS_STORAGE_KEY)).toBe(true);
    expect(keyValueStore.store.size).toBe(0);

    await authService.signOut('user-sec');
    expect(secureStore.store.has(GOOGLE_TOKENS_STORAGE_KEY)).toBe(false);
  });

  it('SEC-03: control de propiedad anti-IDOR en mutaciones de eventos (R3)', async () => {
    const eventsPort = new FakeEventsPort();
    const storagePort = new FakeStoragePort();
    const logger = new FakeLogger();
    const eventsService = createEventsService({ eventsPort, storagePort, logger });

    const created = await eventsService.createEvent(
      {
        title: 'Evento Privado Owner',
        category: 'tech',
        startsAt: '2026-12-20T18:00:00.000Z',
        endsAt: '2026-12-20T20:00:00.000Z',
      },
      'owner-1'
    );

    await expect(
      eventsService.updateEvent(created.id, { title: 'Hackeado' }, 'attacker-2')
    ).rejects.toMatchObject({ code: 'FORBIDDEN_OWNER_ONLY' });

    await expect(
      eventsService.cancelEvent(created.id, 'attacker-2')
    ).rejects.toMatchObject({ code: 'FORBIDDEN_OWNER_ONLY' });

    await expect(
      eventsService.deleteEvent(created.id, 'attacker-2')
    ).rejects.toMatchObject({ code: 'FORBIDDEN_OWNER_ONLY' });

    await expect(
      eventsService.uploadCover(created.id, 'attacker-2', 'file:///tmp/cover.jpg')
    ).rejects.toMatchObject({ code: 'FORBIDDEN_OWNER_ONLY' });
  });

  it('SEC-04: protección anti path traversal en Storage y MediaService (R20)', async () => {
    expect(() => buildCoverStoragePath('../etc', 'evt-1')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user-1', 'evt/../../secret')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user\\1', 'evt-1')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user\u0000', 'evt-1')).toThrow(AppError);
    expect(buildCoverStoragePath('user_1', 'evt-1')).toBe('user_1/evt-1.jpg');

    const mediaPort = new FakeMediaPort();
    const mediaService = createMediaService({ mediaPort, logger: new FakeLogger() });

    mediaPort.libraryResult = { uri: 'file:///tmp/../secret.jpg' };
    await expect(mediaService.pickFromLibrary()).rejects.toMatchObject({
      code: 'API_VALIDATION',
    });

    mediaPort.libraryResult = { uri: 'file:///tmp/bad\u0007.jpg' };
    await expect(mediaService.pickFromLibrary()).rejects.toMatchObject({
      code: 'API_VALIDATION',
    });
  });

  it('SEC-05: redacción de secretos y cero console.* fuera de devLogger.ts (R19)', () => {
    const redacted = redactSensitiveData({
      user: 'ana',
      password: '123',
      nested: {
        accessToken: 'tok-1',
        refreshToken: 'ref-1',
        authorization: 'Bearer abc',
        apikey: 'key-1',
      },
      items: [{ token: 'secret' }],
    }) as Record<string, unknown>;

    expect(redacted.password).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).accessToken).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).refreshToken).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).authorization).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).apikey).toBe('[REDACTED]');
    expect(((redacted.items as unknown[])[0] as Record<string, unknown>).token).toBe(
      '[REDACTED]'
    );

    const files = collectFiles(SRC_DIR, ['__tests__']);
    for (const file of files) {
      const rel = relative(REPO_ROOT, file);
      if (rel === 'src/adapters/devLogger.ts') {
        continue;
      }
      const content = readFileSync(file, 'utf8');
      expect(content.includes('console.'), `${rel} usa console.*`).toBe(false);
    }
  });

  it('SEC-06: URLs exclusivamente HTTPS en validators y src/ (R20)', () => {
    expect(() => assertHttpsUrl('http://api.open-meteo.com/v1/forecast')).toThrow(AppError);
    expect(assertHttpsUrl('https://api.open-meteo.com/v1/forecast')).toContain('https://');

    const files = collectFiles(SRC_DIR, ['__tests__']);
    for (const file of files) {
      const rel = relative(REPO_ROOT, file);
      const content = readFileSync(file, 'utf8');
      expect(content.includes('http://'), `${rel} contiene http://`).toBe(false);
    }
  });

  it('SEC-07: validación estricta de fechas, cupos, títulos y coordenadas (R6, R7)', () => {
    expect(() =>
      validateEventInput({
        title: 'Evento válido',
        category: 'tech',
        startsAt: '2026-12-20T20:00:00.000Z',
        endsAt: '2026-12-20T18:00:00.000Z',
      })
    ).toThrow(AppError);

    expect(() =>
      validateEventInput({
        title: 'Evento válido',
        category: 'tech',
        startsAt: '2026-12-20T18:00:00.000Z',
        endsAt: '2026-12-20T20:00:00.000Z',
        capacity: 0,
      })
    ).toThrow(AppError);

    expect(() =>
      validateEventInput({
        title: 'A'.repeat(81),
        category: 'tech',
        startsAt: '2026-12-20T18:00:00.000Z',
        endsAt: '2026-12-20T20:00:00.000Z',
      })
    ).toThrow(AppError);

    expect(() =>
      validateEventInput({
        title: 'Evento válido',
        category: 'tech',
        startsAt: '2026-12-20T18:00:00.000Z',
        endsAt: '2026-12-20T20:00:00.000Z',
        latitude: Number.NaN,
        longitude: -70.66,
      })
    ).toThrow(AppError);
  });

  it('SEC-08: app.json y src/ sin permisos de ubicación en segundo plano (R11)', () => {
    const forbidden = [
      'NSLocationAlwaysUsageDescription',
      'NSLocationAlwaysAndWhenInUseUsageDescription',
      'locationAlwaysPermission',
      'locationAlwaysAndWhenInUsePermission',
      'requestBackgroundPermissionsAsync',
      'getBackgroundPermissionsAsync',
      'startLocationUpdatesAsync',
    ];

    const appJson = readFileSync(join(REPO_ROOT, 'app.json'), 'utf8');
    for (const token of forbidden) {
      expect(appJson.includes(token), `app.json contiene ${token}`).toBe(false);
    }

    const files = collectFiles(SRC_DIR, ['__tests__']);
    for (const file of files) {
      const rel = relative(REPO_ROOT, file);
      const content = readFileSync(file, 'utf8');
      for (const token of forbidden) {
        expect(content.includes(token), `${rel} contiene ${token}`).toBe(false);
      }
    }
  });
});
