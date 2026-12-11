import { describe, it, expect, vi, beforeEach } from 'vitest'

const q = vi.hoisted(() => ({
  cancelRequest: vi.fn(),
  deactivateSpace: vi.fn(),
  writeAuditLog: vi.fn().mockResolvedValue({ error: null }),
}))
vi.mock('@/lib/admin-queries', () => q)

import { POST as cancel } from '../app/api/requests/[id]/cancel/route'
import { POST as deactivate } from '../app/api/spaces/[id]/deactivate/route'

const call = (handler: typeof cancel) =>
  handler(
    new Request('http://localhost/x', {
      method: 'POST',
      body: JSON.stringify({ adminId: 'a1' }),
    }) as never,
    { params: Promise.resolve({ id: 'r1' }) },
  )

beforeEach(() => vi.clearAllMocks())

describe('cancel request route', () => {
  it('cancels and writes an audit log', async () => {
    q.cancelRequest.mockResolvedValue({ error: null })
    const res = await call(cancel)
    expect(res.status).toBe(200)
    expect(q.writeAuditLog).toHaveBeenCalledWith('a1', 'request_cancel', 'request', 'r1')
  })

  it('returns 500 and skips the audit log on failure', async () => {
    q.cancelRequest.mockResolvedValue({ error: { message: 'boom' } })
    const res = await call(cancel)
    expect(res.status).toBe(500)
    expect(q.writeAuditLog).not.toHaveBeenCalled()
  })
})

describe('deactivate space route', () => {
  it('deactivates and writes an audit log', async () => {
    q.deactivateSpace.mockResolvedValue({ error: null })
    const res = await call(deactivate)
    expect(res.status).toBe(200)
    expect(q.writeAuditLog).toHaveBeenCalledWith('a1', 'space_deactivate', 'space', 'r1')
  })

  it('returns 500 on failure', async () => {
    q.deactivateSpace.mockResolvedValue({ error: { message: 'boom' } })
    const res = await call(deactivate)
    expect(res.status).toBe(500)
  })
})
