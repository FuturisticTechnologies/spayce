'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Config = {
  id: string
  free_spaces_per_month: number
  free_requests_per_month: number
  free_allowance_enabled: boolean
  updated_at: string
}

export function PromoForm({ config, adminId }: { config: Config; adminId: string }) {
  const router = useRouter()
  const [enabled, setEnabled] = useState(config.free_allowance_enabled)
  const [spaces, setSpaces] = useState(config.free_spaces_per_month)
  const [requests, setRequests] = useState(config.free_requests_per_month)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    const res = await fetch('/api/promo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        free_allowance_enabled: enabled,
        free_spaces_per_month: spaces,
        free_requests_per_month: requests,
        adminId,
      }),
    })
    setSaving(false)
    if (res.ok) {
      setMessage('Config saved.')
      router.refresh()
    } else {
      const json = await res.json()
      setMessage(json.error ?? 'Failed to save.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">Free allowance enabled</p>
          <p className="text-xs text-gray-500 mt-0.5">Disabling this stops free credits globally for all users immediately.</p>
        </div>
        <button
          type="button"
          onClick={() => setEnabled(!enabled)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${enabled ? 'bg-indigo-600' : 'bg-gray-300'}`}
        >
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Free spaces per month</label>
          <input
            type="number"
            min={0}
            value={spaces}
            onChange={e => setSpaces(parseInt(e.target.value) || 0)}
            disabled={!enabled}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:bg-gray-50 disabled:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Free requests per month</label>
          <input
            type="number"
            min={0}
            value={requests}
            onChange={e => setRequests(parseInt(e.target.value) || 0)}
            disabled={!enabled}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:bg-gray-50 disabled:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
        Last updated: {new Date(config.updated_at).toLocaleString()}
      </div>

      {message && <p className="text-sm text-gray-600">{message}</p>}

      <button
        type="submit"
        disabled={saving}
        className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save config'}
      </button>
    </form>
  )
}
