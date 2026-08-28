import { getPromoConfig } from '@/lib/admin-queries'
import { headers } from 'next/headers'
import { PromoForm } from './PromoForm'

export default async function PromoPage() {
  const headersList = await headers()
  const adminId = headersList.get('x-admin-id') ?? ''

  const { data: config, error } = await getPromoConfig()

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">Promotional Free Allowance</h1>
      <p className="text-sm text-gray-500 mb-6">
        Control the monthly free credit allowance globally. Changes take effect at the next consumption attempt.
      </p>

      {error && <p className="text-sm text-red-600 mb-4">{error.message}</p>}

      {config && <PromoForm config={config} adminId={adminId} />}
    </div>
  )
}
