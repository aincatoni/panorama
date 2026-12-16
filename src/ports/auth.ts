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

export interface AuthPort {
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile>;
}
