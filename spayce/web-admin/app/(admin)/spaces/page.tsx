import Link from 'next/link'
import { listSpaces, PAGE_SIZE } from '@/lib/admin-queries'
import { SearchInput } from '@/components/SearchInput'
import { StatusFilter } from '@/components/StatusFilter'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'

type Props = { searchParams: Promise<{ q?: string; status?: string; page?: string }> }

export default async function SpacesPage({ searchParams }: Props) {
  const { q = '', status = '', page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1

  const { data: spaces, count, error } = await listSpaces(q, status, page)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Spaces</h1>
        <div className="flex gap-3">
          <StatusFilter options={[
            { value: '', label: 'All statuses' },
            { value: 'active', label: 'Active' },
            { value: 'draft', label: 'Draft' },
            { value: 'closed', label: 'Closed' },
          ]} />
          <SearchInput placeholder="Search by title…" />
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Title', 'Creator', 'Status', 'Created', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(spaces ?? []).map((s: any) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{s.title}</td>
                <td className="px-4 py-3 text-gray-500">{s.profiles?.display_name ?? '—'}</td>
                <td className="px-4 py-3">{statusBadge(s.status)}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(s.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <Link href={`/spaces/${s.id}`} className="text-indigo-600 hover:underline">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!spaces || spaces.length === 0) && <EmptyState />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
