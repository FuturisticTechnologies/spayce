/**
 * When true, app uses local dummy users (no Supabase, no email).
 * Set EXPO_PUBLIC_USE_MOCK_AUTH=true in .env and restart Expo.
 */
export function useMockAuth(): boolean {
  return process.env.EXPO_PUBLIC_USE_MOCK_AUTH === "true";
}
