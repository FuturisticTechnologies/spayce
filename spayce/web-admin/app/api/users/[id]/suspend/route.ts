import { NextRequest, NextResponse } from 'next/server'
import { suspendUser, writeAuditLog } from '@/lib/admin-queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { suspend, adminId } = await req.json()

  const { error } = await suspendUser(id, suspend)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await writeAuditLog(adminId, suspend ? 'user_suspend' : 'user_unsuspend', 'user', id)

  return NextResponse.json({ ok: true })
}
