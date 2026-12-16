import type { EventCategory } from './event';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AuthSession {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  preferredCategories: EventCategory[];
  defaultReminderMinutes: number;
  themePreference: ThemePreference;
  createdAt: string;
  updatedAt: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
}

export interface UpdateProfileInput {
  displayName?: string;
  preferredCategories?: EventCategory[];
  defaultReminderMinutes?: number;
  themePreference?: ThemePreference;
}
