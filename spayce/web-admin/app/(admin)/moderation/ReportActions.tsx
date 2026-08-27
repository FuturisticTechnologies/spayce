'use client'

import { useRouter } from 'next/navigation'

type Props = { reportId: string; adminId: string }

export function ReportActions({ reportId, adminId }: Props) {
  const router = useRouter()

  async function update(status: 'reviewed' | 'dismissed') {
    await fetch(`/api/moderation/${reportId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminId }),
    })
    router.refresh()
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => update('reviewed')}
        className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200"
      >
        Mark reviewed
      </button>
      <button
        onClick={() => update('dismissed')}
        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
      >
        Dismiss
      </button>
    </div>
  )
}
