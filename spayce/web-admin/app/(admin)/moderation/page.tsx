import { listReports, PAGE_SIZE } from '@/lib/admin-queries'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'
import { headers } from 'next/headers'
import Link from 'next/link'
import { ReportActions } from './ReportActions'

type Props = { searchParams: Promise<{ status?: string; page?: string }> }

export default async function ModerationPage({ searchParams }: Props) {
  const { status = 'pending', page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { data: reports, count, error } = await listReports(status, page)

  const tabs = ['pending', 'reviewed', 'dismissed', '']

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Moderation</h1>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {tabs.map(t => (
            <a
              key={t}
              href={`/moderation?status=${t}`}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${status === t ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {t === '' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}
            </a>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Reporter', 'Reported User', 'Reason', 'Status', 'Date', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(reports ?? []).map((r: any) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/users/${r.reporter_id}`} className="text-indigo-600 hover:underline">
                    {r.reporter?.display_name ?? r.reporter_id.slice(0, 8)}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/users/${r.reported_id}`} className="text-indigo-600 hover:underline">
                    {r.reported?.display_name ?? r.reported_id.slice(0, 8)}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700 max-w-[200px] truncate" title={r.details ?? r.reason}>
                  {r.reason}
                </td>
                <td className="px-4 py-3">{statusBadge(r.status)}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {r.status === 'pending' && <ReportActions reportId={r.id} adminId={adminId} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!reports || reports.length === 0) && <EmptyState message="No reports in this status." />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
