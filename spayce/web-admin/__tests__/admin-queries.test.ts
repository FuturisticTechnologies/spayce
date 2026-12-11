import { describe, it, expect, vi, beforeEach } from 'vitest'

const updateUserById = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }))
vi.mock('../lib/supabase', () => ({
  supabaseAdmin: { auth: { admin: { updateUserById } } },
}))

import { suspendUser } from '../lib/admin-queries'

describe('suspendUser', () => {
  beforeEach(() => updateUserById.mockClear())

  it('bans the user when suspending', async () => {
    await suspendUser('u1', true)
    expect(updateUserById).toHaveBeenCalledWith('u1', { ban_duration: '876000h' })
  })

  it('lifts the ban when unsuspending', async () => {
    await suspendUser('u1', false)
    expect(updateUserById).toHaveBeenCalledWith('u1', { ban_duration: 'none' })
  })
})
