import Link from 'next/link'
import { listWallets, PAGE_SIZE } from '@/lib/admin-queries'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'

type Props = { searchParams: Promise<{ page?: string }> }

export default async function WalletsPage({ searchParams }: Props) {
  const { page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1

  const { data: wallets, count, error } = await listWallets(page)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Wallets</h1>
          <p className="text-sm text-gray-500 mt-1">Paid credit balances across all users</p>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['User', 'Role', 'Space Credits', 'Request Credits', 'Last Updated', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(wallets ?? []).map((w: any) => (
              <tr key={w.user_id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {w.profiles?.display_name ?? <span className="text-gray-400 font-mono text-xs">{w.user_id.slice(0, 8)}…</span>}
                </td>
                <td className="px-4 py-3">{w.profiles?.role ? statusBadge(w.profiles.role) : '—'}</td>
                <td className="px-4 py-3">
                  <span className={`font-semibold ${w.spaces_credit > 0 ? 'text-purple-700' : 'text-gray-400'}`}>
                    {w.spaces_credit}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`font-semibold ${w.requests_credit > 0 ? 'text-blue-700' : 'text-gray-400'}`}>
                    {w.requests_credit}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">{new Date(w.updated_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <Link href={`/users/${w.user_id}`} className="text-indigo-600 hover:underline">
                    View user
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!wallets || wallets.length === 0) && <EmptyState message="No wallets found. Users get a wallet on first credit activity." />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
