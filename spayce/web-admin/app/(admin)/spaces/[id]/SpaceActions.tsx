'use client'

import { useRouter } from 'next/navigation'
import { ConfirmDialog } from '@/components/ConfirmDialog'

type Props = { spaceId: string; adminId: string }

export function SpaceActions({ spaceId, adminId }: Props) {
  const router = useRouter()

  async function deactivate() {
    await fetch(`/api/spaces/${spaceId}/deactivate`, {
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
          Deactivate
        </button>
      )}
      title="Deactivate space?"
      description="This will close the space and hide it from search results. This action cannot be undone from the admin panel."
      confirmLabel="Deactivate"
      danger
      onConfirm={deactivate}
    />
  )
}
