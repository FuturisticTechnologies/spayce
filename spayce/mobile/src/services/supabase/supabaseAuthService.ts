import type { IAuthService, SignUpMetadata } from "../contracts/authService";
import { getSupabaseClient, isSupabaseEnvConfigured } from "./supabaseClient";
import { mapSupabaseSession } from "./mapSupabaseAuth";

export const supabaseAuthService: IAuthService = {
  isConfigured() {
    return isSupabaseEnvConfigured;
  },

  async getSession() {
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    const s = data.session;
    return s ? mapSupabaseSession(s) : null;
  },

  onAuthStateChange(callback) {
    const supabase = getSupabaseClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session ? mapSupabaseSession(session) : null);
    });
    return { unsubscribe: () => subscription.unsubscribe() };
  },

  async signInWithPassword(email, password) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? new Error(error.message) : null };
  },

  async signUp(email, password, metadata: SignUpMetadata) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role: metadata.role, display_name: metadata.display_name },
      },
    });
    return { error: error ? new Error(error.message) : null };
  },

  async signInAnonymously() {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInAnonymously();
    return { error: error ? new Error(error.message) : null };
  },

  async signOut() {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  },
};
