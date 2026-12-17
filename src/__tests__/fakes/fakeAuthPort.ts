import { AppError } from '../../domain/errors';
import type { AuthPort, AuthResult, SignUpResult } from '../../ports/auth';
import type {
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  UserProfile,
} from '../../types/auth';

export class FakeAuthPort implements AuthPort {
  private users = new Map<string, { password: string; profile: UserProfile }>();
  private counter = 0;
  requireEmailConfirmation = false;

  seedUser(user: UserProfile, password: string): void {
    this.users.set(user.email.toLowerCase(), { password, profile: user });
  }

  async signIn(input: SignInInput): Promise<AuthResult> {
    const entry = this.users.get(input.email.toLowerCase());
    if (!entry || entry.password !== input.password) {
      throw new AppError('AUTH_INVALID_CREDENTIALS');
    }
    return {
      session: {
        userId: entry.profile.id,
        email: entry.profile.email,
        accessToken: `access-${entry.profile.id}`,
        refreshToken: `refresh-${entry.profile.id}`,
        expiresAt: Date.now() + 3600_000,
      },
      profile: entry.profile,
    };
  }

  async signUp(input: SignUpInput): Promise<SignUpResult> {
    const key = input.email.toLowerCase();
    if (this.users.has(key)) {
      throw new AppError('AUTH_EMAIL_TAKEN');
    }
    this.counter += 1;
    const now = new Date().toISOString();
    const profile: UserProfile = {
      id: `user-${this.counter}`,
      email: key,
      displayName: input.displayName,
      avatarUrl: null,
      preferredCategories: [],
      defaultReminderMinutes: 30,
      themePreference: 'system',
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(key, { password: input.password, profile });
    if (this.requireEmailConfirmation) {
      return {
        status: 'confirmation_required',
        email: key,
      };
    }
    return {
      status: 'authenticated',
      session: {
        userId: profile.id,
        email: profile.email,
        accessToken: `access-${profile.id}`,
        refreshToken: `refresh-${profile.id}`,
        expiresAt: Date.now() + 3600_000,
      },
      profile,
    };
  }

  async signOut(): Promise<void> {}

  async getProfile(userId: string): Promise<UserProfile> {
    for (const entry of this.users.values()) {
      if (entry.profile.id === userId) {
        return entry.profile;
      }
    }
    throw new AppError('AUTH_EXPIRED');
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserProfile> {
    for (const [key, entry] of this.users.entries()) {
      if (entry.profile.id === userId) {
        const updated: UserProfile = {
          ...entry.profile,
          ...input,
          updatedAt: new Date().toISOString(),
        };
        this.users.set(key, { ...entry, profile: updated });
        return updated;
      }
    }
    throw new AppError('AUTH_EXPIRED');
  }
}
