import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getProfileById, getWalletState } from '@/lib/admin-queries'
import { statusBadge } from '@/components/Badge'
import { UserActions } from './UserActions'
import { WalletAdjustForm } from './WalletAdjustForm'

type Props = { params: Promise<{ id: string }> }

export default async function UserDetailPage({ params }: Props) {
  const { id } = await params
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { profile, authUser, error } = await getProfileById(id)
  if (error || !profile) return notFound()

  const { wallet, ledger, allowance } = await getWalletState(id)

  const isSuspended = authUser?.banned_until && new Date(authUser.banned_until) > new Date()

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/users" className="text-sm text-gray-500 hover:text-gray-700">← Users</Link>
      </div>

      {/* Profile card */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{profile.display_name ?? 'Unnamed user'}</h1>
            <p className="text-sm text-gray-500 mt-0.5">{authUser?.email ?? '—'}</p>
            <div className="flex gap-2 mt-2">
              {statusBadge(profile.role)}
              {statusBadge(profile.verification_status)}
              {isSuspended && statusBadge('suspended')}
            </div>
          </div>
          <UserActions userId={id} adminId={adminId} isSuspended={!!isSuspended} />
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div><p className="text-gray-500">Phone</p><p className="font-medium">{profile.phone ?? '—'}</p></div>
          <div><p className="text-gray-500">City</p><p className="font-medium">{profile.city ?? '—'}</p></div>
          <div><p className="text-gray-500">Joined</p><p className="font-medium">{new Date(profile.created_at).toLocaleDateString()}</p></div>
          <div><p className="text-gray-500">User ID</p><p className="font-mono text-xs text-gray-400 truncate">{id}</p></div>
        </div>
      </div>

      {/* Wallet */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Wallet</h2>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-purple-50 rounded-xl p-4">
            <p className="text-xs text-purple-600 font-medium">Space Credits (paid)</p>
            <p className="text-3xl font-bold text-purple-900 mt-1">{wallet?.spaces_credit ?? 0}</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="text-xs text-blue-600 font-medium">Request Credits (paid)</p>
            <p className="text-3xl font-bold text-blue-900 mt-1">{wallet?.requests_credit ?? 0}</p>
          </div>
        </div>

        {allowance.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium text-gray-500 mb-2">Monthly allowance usage</p>
            <div className="space-y-1">
              {allowance.map(a => (
                <div key={a.month} className="flex gap-4 text-sm text-gray-600">
                  <span className="w-28">{new Date(a.month).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span>
                  <span>Spaces used: {a.spaces_used}</span>
                  <span>Requests used: {a.requests_used}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <WalletAdjustForm userId={id} adminId={adminId} />
      </div>

      {/* Ledger */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Wallet Ledger</h2>
        {ledger.length === 0
          ? <p className="text-sm text-gray-400">No ledger entries.</p>
          : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200">
                <tr>
                  {['Action', 'Spaces Δ', 'Requests Δ', 'Reason', 'Date'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-gray-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ledger.map(l => (
                  <tr key={l.id}>
                    <td className="py-2">{statusBadge(l.action)}</td>
                    <td className={`py-2 font-mono ${l.spaces_delta > 0 ? 'text-green-600' : l.spaces_delta < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                      {l.spaces_delta > 0 ? '+' : ''}{l.spaces_delta}
                    </td>
                    <td className={`py-2 font-mono ${l.requests_delta > 0 ? 'text-green-600' : l.requests_delta < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                      {l.requests_delta > 0 ? '+' : ''}{l.requests_delta}
                    </td>
                    <td className="py-2 text-gray-500">{l.reason ?? '—'}</td>
                    <td className="py-2 text-gray-400">{new Date(l.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </div>
    </div>
  )
}
