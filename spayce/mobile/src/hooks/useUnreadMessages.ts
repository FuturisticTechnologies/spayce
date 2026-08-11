import { useEffect, useState } from "react";
import { chatService } from "../services/registry";
import { useAuth } from "../contexts/AuthContext";

export function useUnreadMessages() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshUnreadCount = async () => {
    if (!user?.id) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      const count = await chatService.getUnreadCount(user.id);
      setUnreadCount(count);
    } catch (error) {
      console.warn("Failed to get unread count:", error);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUnreadCount();
  }, [user?.id]);

  return { unreadCount, loading, refreshUnreadCount };
}