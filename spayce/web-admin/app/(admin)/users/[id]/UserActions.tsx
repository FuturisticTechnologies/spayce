'use client'

import { useRouter } from 'next/navigation'
import { ConfirmDialog } from '@/components/ConfirmDialog'

type Props = { userId: string; adminId: string; isSuspended: boolean }

export function UserActions({ userId, adminId, isSuspended }: Props) {
  const router = useRouter()

  async function toggleSuspend() {
    await fetch(`/api/users/${userId}/suspend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ suspend: !isSuspended, adminId }),
    })
    router.refresh()
  }

  return (
    <div className="flex gap-2">
      <ConfirmDialog
        trigger={open => (
          <button
            onClick={open}
            className={`px-3 py-1.5 text-sm rounded-lg border ${
              isSuspended
                ? 'border-green-300 text-green-700 hover:bg-green-50'
                : 'border-red-300 text-red-700 hover:bg-red-50'
            }`}
          >
            {isSuspended ? 'Unsuspend' : 'Suspend'}
          </button>
        )}
        title={isSuspended ? 'Unsuspend user?' : 'Suspend user?'}
        description={
          isSuspended
            ? 'This will restore access to the account.'
            : 'This will immediately block the user from signing in.'
        }
        confirmLabel={isSuspended ? 'Unsuspend' : 'Suspend'}
        danger={!isSuspended}
        onConfirm={toggleSuspend}
      />
    </div>
  )
}
