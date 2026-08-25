import { listTransactions, PAGE_SIZE } from '@/lib/admin-queries'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'
import Link from 'next/link'

type Props = { searchParams: Promise<{ page?: string; userId?: string }> }

export default async function TransactionsPage({ searchParams }: Props) {
  const { page: pageStr = '1', userId = '' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1

  const { data: txns, count, error } = await listTransactions(userId, page)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Transactions</h1>
        <span className="text-sm text-gray-500">{count ?? 0} total verified purchases</span>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['User', 'Store', 'Pack', 'Qty', 'Transaction ID', 'Date'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(txns ?? []).map((t: any) => (
              <tr key={t.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/users/${t.user_id}`} className="text-indigo-600 hover:underline font-mono text-xs">
                    {t.user_id.slice(0, 8)}…
                  </Link>
                </td>
                <td className="px-4 py-3">{statusBadge(t.store)}</td>
                <td className="px-4 py-3">{statusBadge(t.pack_type)}</td>
                <td className="px-4 py-3 font-medium">{t.quantity_granted}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-400 max-w-[180px] truncate">{t.transaction_id}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(t.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!txns || txns.length === 0) && <EmptyState message="No verified transactions yet." />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
