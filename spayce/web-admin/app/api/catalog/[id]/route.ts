import { NextRequest, NextResponse } from 'next/server'
import { updateProduct } from '@/lib/admin-queries'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()

  const patch: Record<string, unknown> = {}
  if (body.apple_product_id !== undefined) patch.apple_product_id = body.apple_product_id || null
  if (body.google_product_id !== undefined) patch.google_product_id = body.google_product_id || null
  if (body.quantity !== undefined) patch.quantity = body.quantity

  const { error } = await updateProduct(id, patch)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
