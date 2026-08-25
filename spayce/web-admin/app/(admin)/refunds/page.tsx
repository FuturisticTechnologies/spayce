import { supabaseAdmin } from '@/lib/supabase'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { statusBadge } from '@/components/Badge'
import { PAGE_SIZE } from '@/lib/admin-queries'
import Link from 'next/link'
import { headers } from 'next/headers'
import { RefundActions } from './RefundActions'

type Props = { searchParams: Promise<{ page?: string }> }

export default async function RefundsPage({ searchParams }: Props) {
  const { page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { data: actions, count, error } = await supabaseAdmin
    .from('billing_admin_actions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Refunds & Adjustments</h1>
        <p className="text-sm text-gray-500">Manual credit adjustments made by admins</p>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Target User', 'Action', 'Spaces Δ', 'Requests Δ', 'Reason', 'Date'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(actions ?? []).map((a: any) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/users/${a.target_user_id}`} className="text-indigo-600 hover:underline font-mono text-xs">
                    {a.target_user_id.slice(0, 8)}…
                  </Link>
                </td>
                <td className="px-4 py-3">{statusBadge(a.action)}</td>
                <td className={`px-4 py-3 font-mono font-medium ${a.spaces_adjust > 0 ? 'text-green-600' : a.spaces_adjust < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {a.spaces_adjust > 0 ? '+' : ''}{a.spaces_adjust}
                </td>
                <td className={`px-4 py-3 font-mono font-medium ${a.requests_adjust > 0 ? 'text-green-600' : a.requests_adjust < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {a.requests_adjust > 0 ? '+' : ''}{a.requests_adjust}
                </td>
                <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{a.reason}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(a.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!actions || actions.length === 0) && <EmptyState message="No adjustments recorded yet." />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />

      <div className="mt-8 bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-2">Issue a refund or goodwill credit</h2>
        <p className="text-sm text-gray-500 mb-4">
          To adjust credits for a specific user, go to their{' '}
          <Link href="/users" className="text-indigo-600 hover:underline">user profile</Link>{' '}
          and use the wallet adjustment form.
        </p>
      </div>
    </div>
  )
}
