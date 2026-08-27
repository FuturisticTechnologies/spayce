import { listAuditLog, PAGE_SIZE } from '@/lib/admin-queries'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'

type Props = { searchParams: Promise<{ page?: string }> }

export default async function AuditLogPage({ searchParams }: Props) {
  const { page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1

  const { data: logs, count, error } = await listAuditLog(page)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Audit Log</h1>
          <p className="text-sm text-gray-500 mt-1">Immutable record of all admin actions</p>
        </div>
        <span className="text-sm text-gray-500">{count ?? 0} entries</span>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Admin', 'Action', 'Target type', 'Target ID', 'Payload', 'Date'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(logs ?? []).map((l: any) => (
              <tr key={l.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{l.admin_id.slice(0, 8)}…</td>
                <td className="px-4 py-3 font-medium text-gray-800">{l.action.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3 text-gray-500">{l.target_type ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-400 max-w-[120px] truncate">{l.target_id ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-400 max-w-[180px] truncate">
                  {l.payload && Object.keys(l.payload).length > 0 ? JSON.stringify(l.payload) : '—'}
                </td>
                <td className="px-4 py-3 text-gray-500">{new Date(l.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!logs || logs.length === 0) && <EmptyState message="No admin actions recorded yet." />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
