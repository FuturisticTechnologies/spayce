import type { IProfileService } from "../contracts/profileService";
import type { Profile } from "../../types/models";
import { getSupabaseClient } from "./supabaseClient";

export const supabaseProfileService: IProfileService = {
  async getByUserId(userId: string): Promise<Profile | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (error) {
      console.warn("[profileService]", error.message);
      return null;
    }
    return data as Profile | null;
  },
};
