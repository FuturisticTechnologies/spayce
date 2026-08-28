import { getDashboardMetrics } from '@/lib/admin-queries'
import { supabaseAdmin as db } from '@/lib/supabase'

export default async function ReportsPage() {
  const metrics = await getDashboardMetrics()

  // Free vs paid usage this month
  const thisMonth = new Date()
  thisMonth.setDate(1)
  const monthStr = thisMonth.toISOString().slice(0, 10)

  const [freeUsage, paidTxns, adminActions, pendingReports] = await Promise.all([
    db.from('user_monthly_allowance_usage')
      .select('spaces_used, requests_used')
      .eq('month', monthStr),
    db.from('billing_transactions').select('id', { count: 'exact', head: true }),
    db.from('billing_admin_actions').select('id', { count: 'exact', head: true }),
    db.from('user_reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])

  const totalFreeSpaces = (freeUsage.data ?? []).reduce((s, r) => s + r.spaces_used, 0)
  const totalFreeRequests = (freeUsage.data ?? []).reduce((s, r) => s + r.requests_used, 0)

  const stats = [
    { label: 'Total users',             value: metrics.totalUsers },
    { label: 'Total spaces',            value: metrics.totalSpaces },
    { label: 'Total requests',          value: metrics.totalRequests },
    { label: 'Verified transactions',   value: metrics.totalTransactions },
    { label: 'Free spaces used (month)',    value: totalFreeSpaces },
    { label: 'Free requests used (month)',  value: totalFreeRequests },
    { label: 'Admin adjustments total', value: adminActions.count ?? 0 },
    { label: 'Pending reports',         value: pendingReports.count ?? 0 },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">Reports & Metrics</h1>
      <p className="text-sm text-gray-500 mb-8">Platform-wide summary. Free usage stats reset each calendar month.</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map(s => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl px-5 py-4">
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{s.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 text-sm text-yellow-800">
        Detailed charts and time-series reports will be available in a future release. Use your Supabase dashboard for advanced SQL queries.
      </div>
    </div>
  )
}
