import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { dashboardDataService, isBackendConfigured, profileService } from "../services";
import type { DashboardCounts } from "../types/dashboard";
import type { Profile } from "../types/models";

const ZERO_COUNTS: DashboardCounts = {
  mySpaces: 0,
  myRequestsSent: 0,
  unreadNotifications: 0,
};

export type DashboardDataState = {
  profile: Profile | null;
  profileLoading: boolean;
  counts: DashboardCounts | null;
  countsLoading: boolean;
  error: Error | null;
  refreshing: boolean;
  retry: () => void;
  refresh: () => Promise<void>;
};

export function useDashboardData(): DashboardDataState {
  const { user, profile: authProfile } = useAuth();
  const userId = user?.id ?? null;
  const configured = isBackendConfigured();

  const [retryKey, setRetryKey] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [countsLoading, setCountsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const retry = useCallback(() => {
    setError(null);
    setRetryKey((k) => k + 1);
  }, []);

  const refresh = useCallback(async () => {
    if (!userId || !configured) return;
    setRefreshing(true);
    setError(null);
    try {
      const snap = await dashboardDataService.loadSnapshot(userId);
      setProfile(snap.profile);
      setCounts(snap.counts);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setRefreshing(false);
    }
  }, [userId, configured]);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setCounts(null);
      setProfileLoading(false);
      setCountsLoading(false);
      setError(null);
      return;
    }
    if (configured) return;
    setProfile(authProfile ?? null);
    setCounts(ZERO_COUNTS);
    setProfileLoading(false);
    setCountsLoading(false);
    setError(null);
  }, [userId, configured, authProfile]);

  useEffect(() => {
    if (!userId || !configured) return;

    let cancelled = false;
    setProfileLoading(true);
    setCountsLoading(true);
    setError(null);

    profileService.getByUserId(userId).then(
      (p) => {
        if (!cancelled) {
          setProfile(p);
          setProfileLoading(false);
        }
      },
      (e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e : new Error(String(e)));
          setProfileLoading(false);
        }
      }
    );

    dashboardDataService.loadCounts(userId).then(
      (c) => {
        if (!cancelled) {
          setCounts(c);
          setCountsLoading(false);
        }
      },
      (e) => {
        if (!cancelled) {
          setError((prev) => prev ?? (e instanceof Error ? e : new Error(String(e))));
          setCountsLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [userId, configured, retryKey]);

  return {
    profile,
    profileLoading,
    counts,
    countsLoading,
    error,
    refreshing,
    retry,
    refresh,
  };
}
