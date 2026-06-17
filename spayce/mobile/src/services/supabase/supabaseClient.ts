import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseStorage } from "../../lib/supabaseStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseEnvConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Lazily created Supabase client. Only imported by Supabase service implementations.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        storage: supabaseStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
