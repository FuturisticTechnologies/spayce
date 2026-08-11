import { NextRequest, NextResponse } from 'next/server'
import { cancelRequest, writeAuditLog } from '@/lib/admin-queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { adminId } = await req.json()

  const { error } = await cancelRequest(id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await writeAuditLog(adminId, 'request_cancel', 'request', id)

  return NextResponse.json({ ok: true })
}
