import { describe, it, expect, vi } from 'vitest'

const adjustWallet = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }))
vi.mock('@/lib/admin-queries', () => ({ adjustWallet }))

import { POST } from '../app/api/wallets/[userId]/adjust/route'

const call = (body: unknown) =>
  POST(
    new Request('http://localhost/api/wallets/u1/adjust', {
      method: 'POST',
      body: JSON.stringify(body),
    }) as never,
    { params: Promise.resolve({ userId: 'u1' }) },
  )

describe('POST /api/wallets/[userId]/adjust', () => {
  it('rejects a missing reason without touching the wallet', async () => {
    const res = await call({ spacesAdjust: 1, requestsAdjust: 0, reason: '  ', adminId: 'a1' })
    expect(res.status).toBe(400)
    expect(adjustWallet).not.toHaveBeenCalled()
  })

  it('adjusts the wallet when a reason is given', async () => {
    const res = await call({ spacesAdjust: 1, requestsAdjust: 0, reason: 'goodwill', adminId: 'a1' })
    expect(res.status).toBe(200)
    expect(adjustWallet).toHaveBeenCalledWith('a1', 'u1', 1, 0, 'goodwill')
  })
})
