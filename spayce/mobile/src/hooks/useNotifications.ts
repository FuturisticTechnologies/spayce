import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { notificationService } from "../services";
import type { AppNotification } from "../services/contracts/notificationService";

export type UseNotificationsState = {
  notifications: AppNotification[];
  loading: boolean;
  error: Error | null;
  refreshing: boolean;
  unreadCount: number;
  refresh: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  retry: () => void;
};

export function useNotifications(): UseNotificationsState {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [retryKey, setRetryKey] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const refresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    setError(null);
    try {
      const data = await notificationService.getNotifications(userId);
      setNotifications(data);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setRefreshing(false);
    }
  }, [userId]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      try {
        await notificationService.markAsRead(notificationId);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n
          )
        );
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
      }
    },
    []
  );

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    try {
      await notificationService.markAllAsRead(userId);
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() }))
      );
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [userId]);

  const retry = useCallback(() => {
    setError(null);
    setRetryKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    notificationService.getNotifications(userId).then(
      (data) => {
        if (!cancelled) {
          setNotifications(data);
          setLoading(false);
        }
      },
      (e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e : new Error(String(e)));
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [userId, retryKey]);

  return {
    notifications,
    loading,
    error,
    refreshing,
    unreadCount,
    refresh,
    markAsRead,
    markAllAsRead,
    retry,
  };
}
