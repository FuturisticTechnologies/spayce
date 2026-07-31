import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Session-aware server client — uses anon key, respects RLS
// Use this in Server Components and Route Handlers to read the current session
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )
}
