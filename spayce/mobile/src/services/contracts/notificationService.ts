export interface AppNotification {
  id: string;
  userId: string;
  kind: string;
  title: string;
  body: string | null;
  data: Record<string, any> | null;
  readAt: string | null;
  createdAt: string;
}

export interface INotificationService {
  getNotifications(userId: string): Promise<AppNotification[]>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
}
