import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getRequestById } from '@/lib/admin-queries'
import { statusBadge } from '@/components/Badge'
import { RequestActions } from './RequestActions'

type Props = { params: Promise<{ id: string }> }

export default async function RequestDetailPage({ params }: Props) {
  const { id } = await params
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { data: request, error } = await getRequestById(id)
  if (error || !request) return notFound()

  const r = request as any

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/requests" className="text-sm text-gray-500 hover:text-gray-700">← Requests</Link>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{r.title}</h1>
            <div className="flex gap-2 mt-2">{statusBadge(r.status)}</div>
          </div>
          {r.status === 'open' && (
            <RequestActions requestId={id} adminId={adminId} />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-gray-500">Sender</p>
            <Link href={`/users/${r.profiles?.id}`} className="font-medium text-indigo-600 hover:underline">
              {r.profiles?.display_name ?? '—'}
            </Link>
          </div>
          <div><p className="text-gray-500">Created</p><p className="font-medium">{new Date(r.created_at).toLocaleDateString()}</p></div>
          <div><p className="text-gray-500">Last updated</p><p className="font-medium">{new Date(r.updated_at).toLocaleDateString()}</p></div>
          <div><p className="text-gray-500">Request ID</p><p className="font-mono text-xs text-gray-400">{id}</p></div>
        </div>

        {r.body && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-1">Details</p>
            <p className="text-sm text-gray-700">{r.body}</p>
          </div>
        )}
      </div>
    </div>
  )
}
