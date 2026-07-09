import { DB_TABLES } from "../../config/dbTables";
import { getSupabaseClient } from "./supabaseClient";
import { supabaseWalletService } from "./supabaseWalletService";
import type { 
  CreateRequestDTO, 
  IRequestService, 
  RequestItem 
} from "../contracts/requestService";

export const supabaseRequestService: IRequestService = {
  async createRequest(data: CreateRequestDTO) {
    const supabase = getSupabaseClient();
    const walletState = await supabaseWalletService.consumeRequestCredit(data.senderUserId);

    const payload = {
      space_id: data.spaceId,
      sender_user_id: data.senderUserId,
      title: data.itemDetails, // Using title for item details
      body: data.comments || "", // Using body for comments
      requested_kg: data.requestedKg,
      approx_cost: data.approxCost,
      status: "open",
    };

    const { error, data: inserted } = await supabase
      .from(DB_TABLES.requests)
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return { request: inserted, walletState };
  },

  async getMyRequestsSent(userId: string): Promise<RequestItem[]> {
    const supabase = getSupabaseClient();
    
    // Join with spaces to show route info to the sender
    const { data, error } = await supabase
      .from(DB_TABLES.requests)
      .select(`
        id,
        space_id,
        sender_user_id,
        title,
        body,
        status,
        requested_kg,
        approx_cost,
        created_at,
        spaces (title, from_city, to_city, travel_date)
      `)
      .eq("sender_user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data.map((item: any) => ({
      id: item.id,
      spaceId: item.space_id,
      senderUserId: item.sender_user_id,
      itemDetails: item.title,
      comments: item.body,
      status: item.status,
      requestedKg: item.requested_kg,
      approxCost: item.approx_cost,
      createdAt: item.created_at,
      spaceTitle: item.spaces?.title || "Unknown Space",
      spaceFromCity: item.spaces?.from_city || "Unknown",
      spaceToCity: item.spaces?.to_city || "Unknown",
      spaceTravelDate: item.spaces?.travel_date || "Flexible",
    }));
  },

  async getRequestsForSpace(spaceId: string): Promise<RequestItem[]> {
    const supabase = getSupabaseClient();
    
    // Join with profiles to show sender info to the traveller
    const { data, error } = await supabase
      .from(DB_TABLES.requests)
      .select(`
        id,
        space_id,
        sender_user_id,
        title,
        body,
        status,
        requested_kg,
        approx_cost,
        created_at,
        profiles!sender_user_id (display_name, avatar_url)
      `)
      .eq("space_id", spaceId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data.map((item: any) => ({
      id: item.id,
      spaceId: item.space_id,
      senderUserId: item.sender_user_id,
      itemDetails: item.title,
      comments: item.body,
      status: item.status,
      requestedKg: item.requested_kg,
      approxCost: item.approx_cost,
      createdAt: item.created_at,
      senderName: item.profiles?.display_name || item.sender_user_id,
      senderAvatar: item.profiles?.avatar_url || null,
    }));
  },

  async updateRequestStatus(requestId: string, status: "accepted" | "rejected" | "cancelled"): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from(DB_TABLES.requests)
      .update({ status })
      .eq("id", requestId);
      
    if (error) throw error;
  },

  async hasActiveRequest(spaceId: string, userId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from(DB_TABLES.requests)
      .select("id")
      .eq("space_id", spaceId)
      .eq("sender_user_id", userId)
      .in("status", ["open", "accepted"])
      .limit(1);

    if (error) throw error;
    return data && data.length > 0;
  }
};
