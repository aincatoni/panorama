import type { Session } from '@supabase/supabase-js';
import { AppError } from '../domain/errors';
import type { AuthPort, AuthResult, SignUpResult } from '../ports/auth';
import type {
  AuthSession,
  SignInInput,
  SignUpInput,
  ThemePreference,
  UpdateProfileInput,
  UserProfile,
} from '../types/auth';
import type { EventCategory } from '../types/event';
import { getSupabaseClient } from './supabaseClient';

interface ProfileRow {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  preferred_categories: EventCategory[] | null;
  default_reminder_minutes: number | null;
  theme_preference: ThemePreference | null;
  created_at: string;
  updated_at: string;
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    preferredCategories: row.preferred_categories ?? [],
    defaultReminderMinutes: row.default_reminder_minutes ?? 30,
    themePreference: row.theme_preference ?? 'system',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSession(session: Session): AuthSession {
  return {
    userId: session.user.id,
    email: session.user.email ?? '',
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: (session.expires_at ?? Math.floor(Date.now() / 1000) + 3600) * 1000,
  };
}

function mapAuthError(message: string, cause: unknown): AppError {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return new AppError('AUTH_EMAIL_TAKEN', undefined, cause);
  }
  if (lower.includes('email not confirmed')) {
    return new AppError(
      'AUTH_INVALID_CREDENTIALS',
      'Debes confirmar tu correo electrónico antes de iniciar sesión.',
      cause
    );
  }
  if (lower.includes('invalid login') || lower.includes('invalid credentials')) {
    return new AppError('AUTH_INVALID_CREDENTIALS', undefined, cause);
  }
  return new AppError('API_SERVER', message, cause);
}

export const supabaseAuthAdapter: AuthPort = {
  async signIn(input: SignInInput): Promise<AuthResult> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error || !data.session || !data.user) {
      throw mapAuthError(error?.message ?? 'Error de autenticación', error);
    }

    const profile = await this.getProfile(data.user.id);
    return {
      session: mapSession(data.session),
      profile,
    };
  },

  async signUp(input: SignUpInput): Promise<SignUpResult> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: 'panorama://',
        data: {
          display_name: input.displayName,
        },
      },
    });

    if (error || !data.user) {
      throw mapAuthError(error?.message ?? 'No fue posible crear la cuenta', error);
    }

    if (!data.session) {
      return {
        status: 'confirmation_required',
        email: input.email,
      };
    }

    const profile = await this.getProfile(data.user.id);
    return {
      status: 'authenticated',
      session: mapSession(data.session),
      profile,
    };
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  },

  async getProfile(userId: string): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single<ProfileRow>();

    if (error || !data) {
      throw new AppError('AUTH_EXPIRED', undefined, error);
    }
    return mapProfile(data);
  },

  async updateProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    const payload: Record<string, unknown> = {};
    if (input.displayName !== undefined) {
      payload.display_name = input.displayName;
    }
    if (input.preferredCategories !== undefined) {
      payload.preferred_categories = input.preferredCategories;
    }
    if (input.defaultReminderMinutes !== undefined) {
      payload.default_reminder_minutes = input.defaultReminderMinutes;
    }
    if (input.themePreference !== undefined) {
      payload.theme_preference = input.themePreference;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single<ProfileRow>();

    if (error || !data) {
      throw new AppError('API_SERVER', error?.message, error);
    }
    return mapProfile(data);
  },
};
