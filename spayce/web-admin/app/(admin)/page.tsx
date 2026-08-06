import { headers } from 'next/headers'
import { getDashboardMetrics } from '@/lib/admin-queries'
import Link from 'next/link'

export default async function DashboardPage() {
  const headersList = await headers()
  const role = headersList.get('x-admin-role') ?? ''

  const metrics = await getDashboardMetrics()

  const stats = [
    { label: 'Total Users',         value: metrics.totalUsers,        href: '/users' },
    { label: 'Total Spaces',        value: metrics.totalSpaces,       href: '/spaces' },
    { label: 'Total Requests',      value: metrics.totalRequests,     href: '/requests' },
    { label: 'Verified Purchases',  value: metrics.totalTransactions, href: '/transactions' },
  ]

  const quickLinks = [
    { label: 'Pending reports',    href: '/moderation?status=pending',  description: 'Review flagged users' },
    { label: 'Product catalog',    href: '/catalog',                     description: 'Map iOS & Android product IDs' },
    { label: 'Promo allowance',    href: '/promo',                       description: 'Enable / disable free credits' },
    { label: 'Audit log',          href: '/audit',                       description: 'All admin actions' },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Signed in as <span className="font-medium">{role.replace(/_/g, ' ')}</span>
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map(s => (
          <Link key={s.label} href={s.href} className="bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-indigo-300 transition-colors">
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{s.value.toLocaleString()}</p>
          </Link>
        ))}
      </div>

      <h2 className="text-sm font-semibold text-gray-700 mb-3">Quick links</h2>
      <div className="grid grid-cols-2 gap-3">
        {quickLinks.map(l => (
          <Link key={l.label} href={l.href} className="bg-white border border-gray-200 rounded-xl px-4 py-3 hover:border-indigo-300 transition-colors">
            <p className="text-sm font-medium text-gray-900">{l.label}</p>
            <p className="text-xs text-gray-500 mt-0.5">{l.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
