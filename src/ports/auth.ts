import type {
  AuthSession,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  UserProfile,
} from '../types/auth';

export interface AuthResult {
  session: AuthSession;
  profile: UserProfile;
}

export type SignUpResult =
  | { status: 'authenticated'; session: AuthSession; profile: UserProfile }
  | { status: 'confirmation_required'; email: string };

export interface AuthPort {
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  signOut(): Promise<void>;
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile>;
}
