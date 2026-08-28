import { listProducts } from '@/lib/admin-queries'
import { EmptyState } from '@/components/EmptyState'
import { statusBadge } from '@/components/Badge'
import { CatalogRow } from './CatalogRow'

export default async function CatalogPage() {
  const { data: products, error } = await listProducts()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Product Catalog</h1>
          <p className="text-sm text-gray-500 mt-1">Manage IAP product mappings and credit grants</p>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Pack type', 'Qty granted', 'Apple product ID', 'Google product ID', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(products ?? []).map((p: any) => (
              <CatalogRow key={p.id} product={p} />
            ))}
          </tbody>
        </table>
        {(!products || products.length === 0) && <EmptyState message="No products in catalog." />}
      </div>
    </div>
  )
}
