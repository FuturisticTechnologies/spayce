import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useMockAuth } from "../config/dev";
import { createMockAuthBundle } from "../lib/mockAuthUsers";
import { authService, isBackendConfigured, profileService } from "../services";
import type { AuthSession, AuthUser } from "../types/auth";
import type { Profile, UserRole } from "../types/models";

type AuthState = {
  session: AuthSession | null;
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  /** True when backend URL/key missing and mock auth is off */
  configError: boolean;
  /** Local dummy users; no backend */
  mockAuthActive: boolean;
};

type AuthContextValue = AuthState & {
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    role: UserRole,
    displayName: string
  ) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  /** No email; uses EXPO_PUBLIC_USE_MOCK_AUTH */
  signInDummyUser: (role: "sender" | "traveler") => void;
  /** Anonymous session via configured backend */
  signInAnonymously: () => Promise<{ error: Error | null }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const mockMode = useMockAuth();
  const [mockBundle, setMockBundle] = useState<{
    session: AuthSession;
    user: AuthUser;
    profile: Profile;
  } | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const configError = !mockMode && !isBackendConfigured();

  const effectiveSession = mockBundle?.session ?? session;
  const effectiveUser = mockBundle?.user ?? user;
  const effectiveProfile = mockBundle?.profile ?? profile;

  const refreshProfile = useCallback(async () => {
    if (mockBundle || mockMode) return;
    if (!user?.id || configError) {
      setProfile(null);
      return;
    }
    const p = await profileService.getByUserId(user.id);
    setProfile(p);
  }, [user?.id, configError, mockBundle, mockMode]);

  useEffect(() => {
    if (mockMode) {
      setLoading(false);
      return;
    }
    if (configError) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    authService.getSession().then((s) => {
      if (cancelled) return;
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(false);
    });

    const sub = authService.onAuthStateChange((next) => {
      setSession(next);
      setUser(next?.user ?? null);
    });

    return () => {
      cancelled = true;
      sub.unsubscribe();
    };
  }, [configError, mockMode]);

  useEffect(() => {
    if (mockBundle || mockMode) return;
    if (!user?.id || configError) {
      setProfile(null);
      return;
    }
    void profileService.getByUserId(user.id).then(setProfile);
  }, [user?.id, configError, mockBundle, mockMode]);

  const signInDummyUser = useCallback(
    (role: "sender" | "traveler") => {
      if (!mockMode) return;
      setMockBundle(createMockAuthBundle(role));
    },
    [mockMode]
  );

  const signInAnonymously = useCallback(async () => {
    if (configError || mockMode) {
      return { error: new Error("Anonymous sign-in needs backend configured and mock auth off") };
    }
    return authService.signInAnonymously();
  }, [configError, mockMode]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (mockMode) {
        return {
          error: new Error("Dummy mode is on: use “Test as sender/traveler” or turn off EXPO_PUBLIC_USE_MOCK_AUTH."),
        };
      }
      if (configError) return { error: new Error("Backend is not configured") };
      return authService.signInWithPassword(email, password);
    },
    [configError, mockMode]
  );

  const signUp = useCallback(
    async (email: string, password: string, role: UserRole, displayName: string) => {
      if (mockMode) {
        return {
          error: new Error("Dummy mode is on: use Login → test buttons, or disable EXPO_PUBLIC_USE_MOCK_AUTH."),
        };
      }
      if (configError) return { error: new Error("Backend is not configured") };
      return authService.signUp(email, password, {
        role,
        display_name: displayName,
      });
    },
    [configError, mockMode]
  );

  const signOut = useCallback(async () => {
    setMockBundle(null);
    if (!configError && !mockMode) {
      await authService.signOut();
    }
    setProfile(null);
  }, [configError, mockMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session: effectiveSession,
      user: effectiveUser,
      profile: effectiveProfile,
      loading,
      configError,
      mockAuthActive: mockMode || mockBundle !== null,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      signInDummyUser,
      signInAnonymously,
    }),
    [
      effectiveSession,
      effectiveUser,
      effectiveProfile,
      loading,
      configError,
      mockMode,
      mockBundle,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      signInDummyUser,
      signInAnonymously,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
