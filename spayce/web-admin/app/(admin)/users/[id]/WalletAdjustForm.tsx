'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Props = { userId: string; adminId: string }

export function WalletAdjustForm({ userId, adminId }: Props) {
  const router = useRouter()
  const [spacesAdjust, setSpacesAdjust] = useState(0)
  const [requestsAdjust, setRequestsAdjust] = useState(0)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) { setMessage('Reason is required.'); return }
    if (spacesAdjust === 0 && requestsAdjust === 0) { setMessage('Enter a non-zero adjustment.'); return }
    setLoading(true)
    setMessage('')
    const res = await fetch(`/api/wallets/${userId}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spacesAdjust, requestsAdjust, reason, adminId }),
    })
    const json = await res.json()
    setLoading(false)
    if (res.ok) {
      setMessage('Credits adjusted successfully.')
      setSpacesAdjust(0)
      setRequestsAdjust(0)
      setReason('')
      router.refresh()
    } else {
      setMessage(json.error ?? 'Failed to adjust.')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className="text-xs font-medium text-gray-500 mb-3">Manual credit adjustment</p>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Spaces (+ grant, − deduct)</label>
          <input
            type="number"
            value={spacesAdjust}
            onChange={e => setSpacesAdjust(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Requests (+ grant, − deduct)</label>
          <input
            type="number"
            value={requestsAdjust}
            onChange={e => setRequestsAdjust(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>
      <div className="mb-3">
        <label className="block text-xs text-gray-600 mb-1">Reason (required for audit)</label>
        <input
          type="text"
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="e.g. Goodwill credit, refund for failed purchase"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      {message && <p className="text-sm text-gray-600 mb-3">{message}</p>}
      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? 'Saving…' : 'Apply adjustment'}
      </button>
    </form>
  )
}
