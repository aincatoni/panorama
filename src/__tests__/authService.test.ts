import { beforeEach, describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import { createAuthService } from '../services/authService';
import { FakeAuthPort } from './fakes/fakeAuthPort';
import { FakeKeyValueStore } from './fakes/fakeKeyValueStore';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeSecureStore } from './fakes/fakeSecureStore';

describe('AuthService (R1, R4, SEC-02)', () => {
  let authPort: FakeAuthPort;
  let secureStore: FakeSecureStore;
  let keyValueStore: FakeKeyValueStore;
  let logger: FakeLogger;

  beforeEach(() => {
    authPort = new FakeAuthPort();
    secureStore = new FakeSecureStore();
    keyValueStore = new FakeKeyValueStore();
    logger = new FakeLogger();
  });

  it('registra usuario y persiste sesión exclusivamente en SecureStore (nunca en AsyncStorage)', async () => {
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    const result = await service.signUp({
      email: 'pia@ipss.cl',
      password: 'password123',
      displayName: 'Pía Alarcón',
    });

    expect(result.status).toBe('authenticated');
    if (result.status !== 'authenticated') {
      throw new Error('Expected authenticated result');
    }
    expect(result.profile.displayName).toBe('Pía Alarcón');
    expect(secureStore.store.size).toBe(1);
    expect(keyValueStore.store.size).toBe(0);
  });

  it('retorna confirmation_required sin guardar sesión cuando Supabase exige confirmar correo', async () => {
    authPort.requireEmailConfirmation = true;
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    const result = await service.signUp({
      email: 'confirm@ipss.cl',
      password: 'password123',
      displayName: 'ain',
    });

    expect(result).toEqual({
      status: 'confirmation_required',
      email: 'confirm@ipss.cl',
    });
    expect(secureStore.store.size).toBe(0);
    expect(keyValueStore.store.size).toBe(0);
  });

  it('valida credenciales antes de invocar AuthPort y rechaza login inválido', async () => {
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    await expect(
      service.signIn({ email: 'invalido', password: '123' })
    ).rejects.toThrow(AppError);
  });

  it('restaura sesión vigente y limpia sesión expirada lanzando AUTH_EXPIRED', async () => {
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    const signedUp = await service.signUp({
      email: 'ain@ipss.cl',
      password: 'password123',
      displayName: 'Ain Cortés',
    });
    if (signedUp.status !== 'authenticated') {
      throw new Error('Expected authenticated result');
    }

    const restored = await service.restoreSession();
    expect(restored?.session.userId).toBe(signedUp.session.userId);

    // Simular sesión expirada
    await secureStore.setItem(
      'panorama_auth_session_v1',
      JSON.stringify({ ...signedUp.session, expiresAt: Date.now() - 10_000 })
    );

    let capturedError: unknown;
    try {
      await service.restoreSession();
    } catch (err) {
      capturedError = err;
    }
    expect(capturedError).toBeInstanceOf(AppError);
    expect((capturedError as AppError).code).toBe('AUTH_EXPIRED');
    expect(secureStore.store.size).toBe(0);
  });

  it('cierra sesión limpiando SecureStore y calendar_links_v1:<userId> (R4)', async () => {
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    const signedUp = await service.signUp({
      email: 'ain@ipss.cl',
      password: 'password123',
      displayName: 'Ain Cortés',
    });
    if (signedUp.status !== 'authenticated') {
      throw new Error('Expected authenticated result');
    }
    const { session } = signedUp;

    await keyValueStore.setItem(`calendar_links_v1:${session.userId}`, '[]');
    await keyValueStore.setItem('calendar_links_v1:other-user', '[]');

    await service.signOut(session.userId);

    expect(secureStore.store.size).toBe(0);
    expect(await keyValueStore.getItem(`calendar_links_v1:${session.userId}`)).toBeNull();
    expect(await keyValueStore.getItem('calendar_links_v1:other-user')).toBe('[]');
  });

  it('actualiza perfil validando displayName', async () => {
    const service = createAuthService({
      authPort,
      secureStore,
      keyValueStore,
      logger,
    });

    const signedUp = await service.signUp({
      email: 'pia@ipss.cl',
      password: 'password123',
      displayName: 'Pía',
    });
    if (signedUp.status !== 'authenticated') {
      throw new Error('Expected authenticated result');
    }
    const { session } = signedUp;

    await expect(
      service.updateProfile(session.userId, { displayName: 'A' })
    ).rejects.toThrow(AppError);

    const updated = await service.updateProfile(session.userId, {
      displayName: 'Pía Alarcón',
      themePreference: 'dark',
    });
    expect(updated.displayName).toBe('Pía Alarcón');
    expect(updated.themePreference).toBe('dark');
  });
});
