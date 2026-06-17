import type { Session, User as SupabaseUser } from "@supabase/supabase-js";
import type { AuthSession, AuthUser } from "../../types/auth";

export function mapSupabaseUser(u: SupabaseUser): AuthUser {
  return {
    id: u.id,
    email: u.email ?? null,
    metadata: (u.user_metadata ?? undefined) as Record<string, unknown> | undefined,
  };
}

export function mapSupabaseSession(s: Session): AuthSession {
  return {
    accessToken: s.access_token,
    refreshToken: s.refresh_token,
    expiresAt: s.expires_at ?? null,
    user: mapSupabaseUser(s.user),
  };
}
