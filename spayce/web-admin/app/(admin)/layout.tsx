import { headers } from 'next/headers'
import Sidebar from '@/components/Sidebar'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const headersList = await headers()
  const role = headersList.get('x-admin-role') ?? ''

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar role={role} email={user?.email ?? ''} />
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
