import { DB_TABLES } from "../../config/dbTables";
import { getSupabaseClient } from "./supabaseClient";
import type { AppNotification, INotificationService } from "../contracts/notificationService";

export const supabaseNotificationService: INotificationService = {
  async getNotifications(userId: string): Promise<AppNotification[]> {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from(DB_TABLES.notifications)
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data.map((item: any) => ({
      id: item.id,
      userId: item.user_id,
      kind: item.kind,
      title: item.title,
      body: item.body,
      data: item.data,
      readAt: item.read_at,
      createdAt: item.created_at,
    }));
  },

  async markAsRead(notificationId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from(DB_TABLES.notifications)
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .is("read_at", null); // only update if not already read
      
    if (error) throw error;
  },

  async markAllAsRead(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from(DB_TABLES.notifications)
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("read_at", null);
      
    if (error) throw error;
  }
};
