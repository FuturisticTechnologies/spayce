'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const nav = [
  { label: 'Dashboard',       href: '/',               icon: '▦' },
  { label: 'Users',           href: '/users',           icon: '👤' },
  { label: 'Spaces',          href: '/spaces',          icon: '📦' },
  { label: 'Requests',        href: '/requests',        icon: '📋' },
  { label: 'Wallets',         href: '/wallets',         icon: '💳' },
  { label: 'Transactions',    href: '/transactions',    icon: '🧾' },
  { label: 'Refunds',         href: '/refunds',         icon: '↩' },
  { label: 'Promo Allowance', href: '/promo',           icon: '🎁' },
  { label: 'Product Catalog', href: '/catalog',         icon: '🛒' },
  { label: 'Moderation',      href: '/moderation',      icon: '🚩' },
  { label: 'Reports',         href: '/reports',         icon: '📊' },
  { label: 'Audit Log',       href: '/audit',           icon: '🔍' },
]

type Props = { role: string; email: string }

export default function Sidebar({ role, email }: Props) {
  const pathname = usePathname()

  return (
    <aside className="w-60 shrink-0 bg-gray-900 text-gray-100 flex flex-col min-h-screen">
      <div className="px-5 py-5 border-b border-gray-800">
        <p className="text-base font-semibold text-white">Spayce Admin</p>
        <p className="text-xs text-gray-400 mt-0.5 truncate">{email}</p>
        <span className="inline-block mt-1 text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-full">
          {role.replace('_', ' ')}
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(item => {
          const active = item.href === '/'
            ? pathname === '/'
            : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <form action="/auth/signout" method="POST" className="px-5 py-4 border-t border-gray-800">
        <button
          type="submit"
          className="w-full text-left text-sm text-gray-400 hover:text-white transition-colors"
        >
          Sign out
        </button>
      </form>
    </aside>
  )
}
