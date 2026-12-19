import { AppError } from '../domain/errors';
import { GOOGLE_TOKENS_STORAGE_KEY } from '../domain/googleCalendarHelpers';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
} from '../domain/validators';
import type { AuthPort, AuthResult, SignUpResult } from '../ports/auth';
import type { KeyValueStorePort } from '../ports/keyValueStore';
import type { LoggerPort } from '../ports/logger';
import type { SecureStorePort } from '../ports/secureStore';
import type {
  AuthSession,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  UserProfile,
} from '../types/auth';

const SESSION_KEY = 'panorama_auth_session_v1';

export interface AuthServiceDeps {
  authPort: AuthPort;
  secureStore: SecureStorePort;
  keyValueStore: KeyValueStorePort;
  logger: LoggerPort;
}

export interface AuthService {
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  restoreSession(): Promise<AuthResult | null>;
  signOut(userId: string): Promise<void>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile>;
}

export function createAuthService(deps: AuthServiceDeps): AuthService {
  async function persistSession(session: AuthSession): Promise<void> {
    await deps.secureStore.setItem(SESSION_KEY, JSON.stringify(session));
  }

  return {
    async signIn(input) {
      const email = validateEmail(input.email);
      const password = validatePassword(input.password);
      const result = await deps.authPort.signIn({ email, password });
      await persistSession(result.session);
      deps.logger.log('info', 'auth', 'Sesión iniciada', { userId: result.session.userId });
      return result;
    },

    async signUp(input) {
      const email = validateEmail(input.email);
      const password = validatePassword(input.password);
      const displayName = validateDisplayName(input.displayName);
      const result = await deps.authPort.signUp({ email, password, displayName });
      if (result.status === 'authenticated') {
        await persistSession(result.session);
        deps.logger.log('info', 'auth', 'Usuario registrado', {
          userId: result.session.userId,
        });
      } else {
        deps.logger.log('info', 'auth', 'Registro pendiente de confirmación de correo');
      }
      return result;
    },

    async restoreSession() {
      const raw = await deps.secureStore.getItem(SESSION_KEY);
      if (!raw) {
        return null;
      }

      let parsed: AuthSession;
      try {
        parsed = JSON.parse(raw) as AuthSession;
      } catch {
        await deps.secureStore.deleteItem(SESSION_KEY);
        return null;
      }

      if (parsed.expiresAt <= Date.now()) {
        await deps.secureStore.deleteItem(SESSION_KEY);
        throw new AppError('AUTH_EXPIRED');
      }

      const profile = await deps.authPort.getProfile(parsed.userId);
      return { session: parsed, profile };
    },

    async signOut(userId) {
      await deps.authPort.signOut();
      await deps.secureStore.deleteItem(SESSION_KEY);
      await deps.secureStore.deleteItem(GOOGLE_TOKENS_STORAGE_KEY);
      await deps.keyValueStore.removeItem(`calendar_links_v1:${userId}`);
      deps.logger.log('info', 'auth', 'Sesión cerrada', { userId });
    },

    async updateProfile(userId, input) {
      const sanitized: UpdateProfileInput = { ...input };
      if (input.displayName !== undefined) {
        sanitized.displayName = validateDisplayName(input.displayName);
      }
      return deps.authPort.updateProfile(userId, sanitized);
    },
  };
}
