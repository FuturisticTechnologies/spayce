import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'
import { log, traceIdFrom } from '@/lib/logger'

async function authenticate(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const isLoginPage = request.nextUrl.pathname === '/login'

  // Not logged in → redirect to login
  if (!user) {
    if (isLoginPage) return response
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Logged in but on login page → redirect to dashboard
  if (isLoginPage) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Verify this user is an active admin (server-side RBAC)
  // Use service role key here so we can query admin_users bypassing RLS
  const { createClient } = await import('@supabase/supabase-js')
  const adminClient = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const { data: adminUser } = await adminClient
    .from('admin_users')
    .select('role, is_active')
    .eq('id', user.id)
    .single()

  if (!adminUser || !adminUser.is_active) {
    await supabase.auth.signOut()
    return NextResponse.redirect(new URL('/login?error=unauthorized', request.url))
  }

  // Pass role to headers so layouts/pages can read it without a second DB call
  response.headers.set('x-admin-role', adminUser.role)
  response.headers.set('x-admin-id', user.id)

  return response
}

export async function middleware(request: NextRequest) {
  const started = Date.now()
  const response = await authenticate(request)
  log(response.status >= 500 ? 'error' : 'info', 'request', {
    method: request.method,
    path: request.nextUrl.pathname,
    status: response.status,
    duration_ms: Date.now() - started,
    trace_id: traceIdFrom(request.headers),
  })
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/health).*)'],
}
