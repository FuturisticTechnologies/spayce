import type { AuthSession } from "../../types/auth";

export type AuthStateCallback = (session: AuthSession | null) => void;

export type AuthSubscription = { unsubscribe: () => void };

export type SignUpMetadata = {
  role: string;
  display_name: string;
};

/**
 * Authentication backend contract. Screens and React contexts depend on this,
 * not on @supabase/supabase-js.
 */
export interface IAuthService {
  /** True when URL/key (or equivalent) are present for the live backend */
  isConfigured(): boolean;

  getSession(): Promise<AuthSession | null>;

  onAuthStateChange(callback: AuthStateCallback): AuthSubscription;

  signInWithPassword(email: string, password: string): Promise<{ error: Error | null }>;

  signUp(
    email: string,
    password: string,
    metadata: SignUpMetadata
  ): Promise<{ error: Error | null }>;

  signInAnonymously(): Promise<{ error: Error | null }>;

  signOut(): Promise<void>;
}
