import Link from 'next/link'
import { listProfiles, PAGE_SIZE } from '@/lib/admin-queries'
import { SearchInput } from '@/components/SearchInput'
import { Pagination } from '@/components/Pagination'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'

type Props = { searchParams: Promise<{ q?: string; page?: string }> }

export default async function UsersPage({ searchParams }: Props) {
  const { q = '', page: pageStr = '1' } = await searchParams
  const page = Math.max(1, parseInt(pageStr)) - 1

  const { data: profiles, count, error } = await listProfiles(q, page)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Users</h1>
        <SearchInput placeholder="Search by name…" />
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Name', 'Role', 'Verification', 'City', 'Joined', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(profiles ?? []).map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{p.display_name ?? '—'}</td>
                <td className="px-4 py-3">{statusBadge(p.role)}</td>
                <td className="px-4 py-3">{statusBadge(p.verification_status)}</td>
                <td className="px-4 py-3 text-gray-500">{p.city ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(p.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <Link href={`/users/${p.id}`} className="text-indigo-600 hover:underline">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!profiles || profiles.length === 0) && <EmptyState />}
      </div>

      <Pagination page={page + 1} total={count ?? 0} pageSize={PAGE_SIZE} />
    </div>
  )
}
