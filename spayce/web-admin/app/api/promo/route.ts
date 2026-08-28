import { NextRequest, NextResponse } from 'next/server'
import { updatePromoConfig, writeAuditLog } from '@/lib/admin-queries'

export async function PUT(req: NextRequest) {
  const { free_allowance_enabled, free_spaces_per_month, free_requests_per_month, adminId } = await req.json()

  const patch: Record<string, unknown> = {
    free_allowance_enabled,
    free_spaces_per_month,
    free_requests_per_month,
    updated_at: new Date().toISOString(),
  }

  const { error } = await updatePromoConfig(patch)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await writeAuditLog(adminId, 'promo_config_update', 'config', 'billing_config', patch)

  return NextResponse.json({ ok: true })
}
