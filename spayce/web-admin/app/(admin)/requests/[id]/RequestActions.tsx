'use client'

import { useRouter } from 'next/navigation'
import { ConfirmDialog } from '@/components/ConfirmDialog'

type Props = { requestId: string; adminId: string }

export function RequestActions({ requestId, adminId }: Props) {
  const router = useRouter()

  async function cancel() {
    await fetch(`/api/requests/${requestId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId }),
    })
    router.refresh()
  }

  return (
    <ConfirmDialog
      trigger={open => (
        <button onClick={open} className="px-3 py-1.5 text-sm border border-red-300 text-red-700 rounded-lg hover:bg-red-50">
          Cancel Request
        </button>
      )}
      title="Cancel this request?"
      description="This will mark the request as cancelled. The sender will no longer be able to interact with it."
      confirmLabel="Cancel Request"
      danger
      onConfirm={cancel}
    />
  )
}
