import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getSpaceById } from '@/lib/admin-queries'
import { statusBadge } from '@/components/Badge'
import { SpaceActions } from './SpaceActions'

type Props = { params: Promise<{ id: string }> }

export default async function SpaceDetailPage({ params }: Props) {
  const { id } = await params
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { data: space, error } = await getSpaceById(id)
  if (error || !space) return notFound()

  const s = space as any

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/spaces" className="text-sm text-gray-500 hover:text-gray-700">← Spaces</Link>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{s.title}</h1>
            <div className="flex gap-2 mt-2">{statusBadge(s.status)}</div>
          </div>
          {s.status !== 'closed' && (
            <SpaceActions spaceId={id} adminId={adminId} />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-gray-500">Created by</p>
            <Link href={`/users/${s.profiles?.id}`} className="font-medium text-indigo-600 hover:underline">
              {s.profiles?.display_name ?? '—'}
            </Link>
          </div>
          <div><p className="text-gray-500">Created</p><p className="font-medium">{new Date(s.created_at).toLocaleDateString()}</p></div>
          <div><p className="text-gray-500">Last updated</p><p className="font-medium">{new Date(s.updated_at).toLocaleDateString()}</p></div>
          <div><p className="text-gray-500">Space ID</p><p className="font-mono text-xs text-gray-400">{id}</p></div>
        </div>

        {s.description && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-1">Description</p>
            <p className="text-sm text-gray-700">{s.description}</p>
          </div>
        )}
      </div>
    </div>
  )
}
