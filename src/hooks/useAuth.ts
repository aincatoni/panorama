import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { appContainer } from '../composition';
import { isSupabaseConfigured } from '../adapters/supabaseClient';
import type { SignUpResult } from '../ports/auth';
import type {
  AuthSession,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  UserProfile,
} from '../types/auth';

export interface AuthContextValue {
  session: AuthSession | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      if (!isSupabaseConfigured()) {
        if (active) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const restored = await appContainer.authService.restoreSession();
        if (active && restored) {
          setSession(restored.session);
          setProfile(restored.profile);
        }
      } catch (err) {
        appContainer.logger.log('warn', 'auth', 'Sesión previa no restaurada', {
          error: err instanceof Error ? err.message : String(err),
        });
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const result = await appContainer.authService.signIn(input);
    setSession(result.session);
    setProfile(result.profile);
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    const result = await appContainer.authService.signUp(input);
    if (result.status === 'authenticated') {
      setSession(result.session);
      setProfile(result.profile);
    }
    return result;
  }, []);

  const signOut = useCallback(async () => {
    const currentUserId = session?.userId;
    if (currentUserId) {
      await appContainer.authService.signOut(currentUserId);
    }
    setSession(null);
    setProfile(null);
  }, [session]);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!session?.userId) {
        throw new Error('No hay sesión activa.');
      }
      const updated = await appContainer.authService.updateProfile(
        session.userId,
        input
      );
      setProfile(updated);
      return updated;
    },
    [session]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      isLoading,
      isAuthenticated: Boolean(session && profile),
      signIn,
      signUp,
      signOut,
      updateProfile,
    }),
    [session, profile, isLoading, signIn, signUp, signOut, updateProfile]
  );

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
