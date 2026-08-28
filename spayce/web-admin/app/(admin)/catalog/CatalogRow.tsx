'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { statusBadge } from '@/components/Badge'

type Product = {
  id: string
  pack_type: string
  quantity: number
  apple_product_id: string | null
  google_product_id: string | null
}

export function CatalogRow({ product }: { product: Product }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [appleId, setAppleId] = useState(product.apple_product_id ?? '')
  const [googleId, setGoogleId] = useState(product.google_product_id ?? '')
  const [qty, setQty] = useState(product.quantity)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    await fetch(`/api/catalog/${product.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apple_product_id: appleId, google_product_id: googleId, quantity: qty }),
    })
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  if (!editing) {
    return (
      <tr className="hover:bg-gray-50">
        <td className="px-4 py-3">{statusBadge(product.pack_type)}</td>
        <td className="px-4 py-3 font-medium">{product.quantity}</td>
        <td className="px-4 py-3 font-mono text-xs text-gray-500">{product.apple_product_id ?? '—'}</td>
        <td className="px-4 py-3 font-mono text-xs text-gray-500">{product.google_product_id ?? '—'}</td>
        <td className="px-4 py-3">
          <button onClick={() => setEditing(true)} className="text-indigo-600 hover:underline text-sm">Edit</button>
        </td>
      </tr>
    )
  }

  return (
    <tr className="bg-indigo-50">
      <td className="px-4 py-3">{statusBadge(product.pack_type)}</td>
      <td className="px-4 py-3">
        <input
          type="number"
          value={qty}
          onChange={e => setQty(parseInt(e.target.value) || 1)}
          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="text"
          value={appleId}
          onChange={e => setAppleId(e.target.value)}
          className="w-full px-2 py-1 border border-gray-300 rounded font-mono text-xs"
          placeholder="com.example.pack"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="text"
          value={googleId}
          onChange={e => setGoogleId(e.target.value)}
          className="w-full px-2 py-1 border border-gray-300 rounded font-mono text-xs"
          placeholder="com.example.pack"
        />
      </td>
      <td className="px-4 py-3 flex gap-2">
        <button onClick={save} disabled={saving} className="text-sm text-white bg-indigo-600 px-3 py-1 rounded hover:bg-indigo-700 disabled:opacity-50">
          {saving ? '…' : 'Save'}
        </button>
        <button onClick={() => setEditing(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
      </td>
    </tr>
  )
}
