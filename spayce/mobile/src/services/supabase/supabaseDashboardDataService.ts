import { DB_TABLES } from "../../config/dbTables";
import type { DashboardCounts, DashboardSnapshot } from "../../types/dashboard";
import type { IDashboardDataService } from "../contracts/dashboardDataService";
import { getSupabaseClient } from "./supabaseClient";
import { supabaseProfileService } from "./supabaseProfileService";

async function fetchCounts(userId: string): Promise<DashboardCounts> {
  const supabase = getSupabaseClient();
  const [spacesRes, requestsRes, notifRes] = await Promise.all([
    supabase
      .from(DB_TABLES.spaces)
      .select("id", { count: "exact", head: true })
      .eq("created_by", userId)
      .neq("status", "deleted"),
    supabase
      .from(DB_TABLES.requests)
      .select("id", { count: "exact", head: true })
      .eq("sender_user_id", userId),
    supabase
      .from(DB_TABLES.notifications)
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
  ]);

  if (spacesRes.error) throw new Error(spacesRes.error.message);
  if (requestsRes.error) throw new Error(requestsRes.error.message);
  if (notifRes.error) throw new Error(notifRes.error.message);

  return {
    mySpaces: spacesRes.count ?? 0,
    myRequestsSent: requestsRes.count ?? 0,
    unreadNotifications: notifRes.count ?? 0,
  };
}

export const supabaseDashboardDataService: IDashboardDataService = {
  async loadSnapshot(userId: string): Promise<DashboardSnapshot> {
    const [profile, counts] = await Promise.all([
      supabaseProfileService.getByUserId(userId),
      fetchCounts(userId),
    ]);
    return { profile, counts };
  },

  loadCounts(userId: string) {
    return fetchCounts(userId);
  },
};
