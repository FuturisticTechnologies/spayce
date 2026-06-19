/**
 * Provider-agnostic auth shapes used by the app. Map from Supabase/Firebase/REST
 * in the service implementation layer only.
 */

export type AuthUser = {
  id: string;
  email: string | null;
  /** Optional; sign-up metadata, OAuth claims, etc. */
  metadata?: Record<string, unknown>;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
  user: AuthUser;
};
