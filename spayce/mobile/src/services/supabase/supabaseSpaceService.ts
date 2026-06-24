import { DB_TABLES } from "../../config/dbTables";
import { getSupabaseClient } from "./supabaseClient";
import { supabaseWalletService } from "./supabaseWalletService";
import type { 
  CreateSpaceDTO, 
  ISpaceService, 
  MatchItem, 
  SearchSpaceFilters, 
  SpaceItem 
} from "../contracts/spaceService";

export const supabaseSpaceService: ISpaceService = {
  async checkDateOverlap(
    userId: string,
    travelDate: Date,
    landingDate: Date,
    excludeSpaceId?: string
  ): Promise<boolean> {
    const supabase = getSupabaseClient();

    const travelDateStr = travelDate.toISOString().split("T")[0];
    const landingDateStr = landingDate.toISOString().split("T")[0];

    // Fetch all active and draft spaces for the user
    let query = supabase
      .from(DB_TABLES.spaces)
      .select("id, travel_date, landing_date, status")
      .eq("created_by", userId)
      .in("status", ["active", "draft"]);

    // Only exclude a space if excludeSpaceId is provided
    if (excludeSpaceId) {
      query = query.neq("id", excludeSpaceId);
    }

    const { data: userSpaces, error } = await query;

    if (error) throw error;

    // Check for overlaps using the overlap formula:
    // Two date ranges [A1, A2] and [B1, B2] overlap if max(A1, B1) <= min(A2, B2)
    const hasOverlap = userSpaces.some((space: any) => {
      const spaceTravel = new Date(space.travel_date).getTime();
      const spaceLanding = new Date(space.landing_date).getTime();
      const newTravel = new Date(travelDateStr).getTime();
      const newLanding = new Date(landingDateStr).getTime();

      return Math.max(newTravel, spaceTravel) <= Math.min(newLanding, spaceLanding);
    });

    return hasOverlap;
  },

  async createSpace(userId: string, data: CreateSpaceDTO) {
    const supabase = getSupabaseClient();

    // Check for date overlaps before creating
    const hasDateOverlap = await this.checkDateOverlap(userId, data.travelDate, data.landingDate);
    if (hasDateOverlap) {
      throw new Error(
        "You already have a space published during these dates. Please edit the existing space or change your dates."
      );
    }

    const walletState = data.status === "active"
      ? await supabaseWalletService.consumeSpaceCredit(userId)
      : null;

    // Preserve legacy fields for backward compatibility while UI/DB is in transition
    const title = `${data.fromCity} to ${data.toCity}`;
    const desc = `${data.availableKg}KG. ${data.specifications || ""}`;

    const payload = {
      created_by: userId,
      title: title,
      description: desc,
      status: data.status,
      from_country: data.fromCountry,
      from_city: data.fromCity,
      from_area: data.fromArea || null,
      from_postcode: data.fromPostcode || null,
      to_country: data.toCountry,
      to_city: data.toCity,
      to_area: data.toArea || null,
      to_postcode: data.toPostcode || null,
      travel_date: data.travelDate.toISOString().split("T")[0],
      landing_date: data.landingDate.toISOString().split("T")[0],
      available_kg: data.availableKg,
      specifications: data.specifications || null,
      cost_per_kg: data.costPerKg || null,
      currency: data.currency || null,
    };

    const { error, data: inserted } = await supabase
      .from(DB_TABLES.spaces)
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return { space: inserted, walletState };
  },

  async getMySpaces(userId: string): Promise<SpaceItem[]> {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from(DB_TABLES.spaces)
      .select(`
        id,
        title,
        description,
        status,
        from_city,
        to_city,
        from_country,
        to_country,
        travel_date,
        landing_date,
        available_kg,
        specifications,
        created_by,
        cost_per_kg,
        currency,
        requests(count)
      `)
      .eq("created_by", userId)
      .neq("status", "deleted")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data.map((item: any) => ({
      id: item.id,
      title: item.title,
      description: item.description || "No description provided.",
      status: item.status,
      // fallback to legacy split if the migration hasn't backfilled
      fromCity: item.from_city || item.title?.split(" to ")[0] || "Unknown",
      toCity: item.to_city || item.title?.split(" to ")[1] || "Unknown",
      fromCountry: item.from_country || "Unknown",
      toCountry: item.to_country || "Unknown",
      travelDate: item.travel_date || "Flexible",
      landingDate: item.landing_date || "Flexible",
      availableKg: item.available_kg || 0,
      requestsCount: item.requests?.[0]?.count || 0,
      specifications: item.specifications || "",
      createdBy: item.created_by,
      costPerKg: item.cost_per_kg || undefined,
      currency: item.currency || undefined,
    }));
  },

  async getSpaceById(id: string): Promise<SpaceItem> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from(DB_TABLES.spaces)
      .select(`
        id,
        title,
        description,
        status,
        from_city,
        to_city,
        from_country,
        to_country,
        travel_date,
        landing_date,
        available_kg,
        specifications,
        created_by,
        cost_per_kg,
        currency,
        requests(count)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;

    return {
      id: data.id,
      title: data.title,
      description: data.description || "No description provided.",
      status: data.status,
      fromCity: data.from_city || data.title?.split(" to ")[0] || "Unknown",
      toCity: data.to_city || data.title?.split(" to ")[1] || "Unknown",
      fromCountry: data.from_country || "Unknown",
      toCountry: data.to_country || "Unknown",
      travelDate: data.travel_date || "Flexible",
      landingDate: data.landing_date || "Flexible",
      availableKg: data.available_kg || 0,
      requestsCount: data.requests?.[0]?.count || 0,
      specifications: data.specifications || "",
      createdBy: data.created_by,
      costPerKg: data.cost_per_kg || undefined,
      currency: data.currency || undefined,
    };
  },

  async searchSpaces(filters: SearchSpaceFilters): Promise<MatchItem[]> {
    const supabase = getSupabaseClient();
    
    // Get current user to exclude their own spaces
    const { data: { user } } = await supabase.auth.getUser();

    let query = supabase
      .from(DB_TABLES.spaces)
      .select(`
        id,
        title,
        description,
        created_at,
        from_country,
        from_city,
        to_country,
        to_city,
        travel_date,
        available_kg,
        specifications,
        created_by,
        cost_per_kg,
        currency,
        profiles (display_name, avatar_url)
        ${user ? `, requests(id, status, sender_user_id)` : ""}
      `)
      .eq("status", "active");

    if (user) {
      query = query.neq("created_by", user.id);
    }

    // Apply filters directly via DB types
    // Since older data might have null for from_country/to_country, we should also check if the filter matches
    // the generic "title" field OR we just use ilike for the explicit columns.
    
    // For older un-migrated records, we might want an OR condition, but assuming migration ran,
    // they should have 'Unknown' as country. Let's filter explicitly if provided.
    
    if (filters.fromCountry) {
      query = query.ilike("from_country", `%${filters.fromCountry}%`);
    }
    if (filters.fromCity) {
      query = query.or(`from_city.ilike.%${filters.fromCity}%,title.ilike.%${filters.fromCity}%`);
    }
    
    if (filters.toCountry) {
      query = query.ilike("to_country", `%${filters.toCountry}%`);
    }
    if (filters.toCity) {
      query = query.or(`to_city.ilike.%${filters.toCity}%,title.ilike.%${filters.toCity}%`);
    }

    // Apply Sorting
    if (filters.sortBy === "earliest") {
      query = query.order("travel_date", { ascending: true, nullsFirst: false });
    } else {
      // best / default
      query = query.order("created_at", { ascending: false });
    }

    const { data: spaces, error } = await query;
    if (error) throw error;

    return spaces.map((space: any) => {
      // Fallback handlers for unmigrated data
      const from = space.from_city || space.title?.split(" to ")[0] || "Unknown";
      const to = space.to_city || space.title?.split(" to ")[1] || "Unknown";
      
      let specs = space.specifications;
      let kg = space.available_kg;
      
      if (kg == null && space.description) {
        const kgMatch = space.description.match(/^(\d+)KG\./);
        kg = kgMatch ? parseInt(kgMatch[1], 10) : 0;
        if (!specs) {
          specs = kgMatch ? space.description.replace(kgMatch[0], "").trim() : space.description;
        }
      }

      // Check if current user has an active request for this space
      let hasActiveReq = false;
      if (user && space.requests && Array.isArray(space.requests)) {
        hasActiveReq = space.requests.some(
          (r: any) => r.sender_user_id === user.id && (r.status === "open" || r.status === "accepted")
        );
      }

      return {
        id: space.id,
        travellerName: space.profiles?.display_name || "Traveller",
        travellerAvatarUrl: space.profiles?.avatar_url || null,
        fromCity: from,
        toCity: to,
        travelDate: space.travel_date || "Flexible",
        availableKg: kg || 0,
        specsExcerpt: specs || "No special constraints.",
        matchScoreReason: "Found via search",
        hasActiveRequest: hasActiveReq,
        costPerKg: space.cost_per_kg || undefined,
        currency: space.currency || undefined,
      };
    });
  },

  async deleteSpace(id: string, userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from(DB_TABLES.spaces)
      .update({ status: "deleted" })
      .eq("id", id)
      .eq("created_by", userId); // Ensure ownership
      
    if (error) throw error;
  }
};
