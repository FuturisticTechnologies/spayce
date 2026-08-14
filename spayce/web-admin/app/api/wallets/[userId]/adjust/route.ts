import { NextRequest, NextResponse } from 'next/server'
import { adjustWallet } from '@/lib/admin-queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params
  const { spacesAdjust, requestsAdjust, reason, adminId } = await req.json()

  if (!reason?.trim()) return NextResponse.json({ error: 'Reason is required.' }, { status: 400 })

  const { error } = await adjustWallet(adminId, userId, spacesAdjust, requestsAdjust, reason)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
