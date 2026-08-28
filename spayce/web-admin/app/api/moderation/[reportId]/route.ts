import { NextRequest, NextResponse } from 'next/server'
import { updateReportStatus, writeAuditLog } from '@/lib/admin-queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params
  const { status, adminId } = await req.json()

  if (!['reviewed', 'dismissed'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  }

  const { error } = await updateReportStatus(reportId, status)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await writeAuditLog(adminId, `report_${status}`, 'user_report', reportId)

  return NextResponse.json({ ok: true })
}
