import type { AuthSession, AuthUser } from "../types/auth";
import type { Profile, UserRole } from "../types/models";

const ISO = () => new Date().toISOString();

function buildUser(id: string, role: UserRole): AuthUser {
  return {
    id,
    email: `${role}-dummy@spayce.test`,
    metadata: { role },
  };
}

function buildProfile(id: string, role: UserRole): Profile {
  const label = role === "sender" ? "Dummy Sender" : role === "traveler" ? "Dummy Traveler" : "Dummy Admin";
  return {
    id,
    role,
    display_name: label,
    phone: null,
    city: null,
    avatar_url: null,
    verification_status: "unverified",
    created_at: ISO(),
    updated_at: ISO(),
  };
}

function buildSession(user: AuthUser): AuthSession {
  const now = Math.floor(Date.now() / 1000);
  return {
    accessToken: "mock-token",
    refreshToken: "mock-refresh",
    expiresAt: now + 60 * 60 * 24 * 365,
    user,
  };
}

/** Stable UUIDs so UI and future local fixtures stay consistent. */
const IDS: Record<Exclude<UserRole, "admin">, string> = {
  sender: "11111111-1111-4111-8111-111111111111",
  traveler: "22222222-2222-4222-8222-222222222222",
};

export function createMockAuthBundle(role: Exclude<UserRole, "admin">): {
  session: AuthSession;
  user: AuthUser;
  profile: Profile;
} {
  const id = IDS[role];
  const user = buildUser(id, role);
  const profile = buildProfile(id, role);
  const session = buildSession(user);
  return { session, user, profile };
}
