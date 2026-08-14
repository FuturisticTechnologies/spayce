'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

type Props = {
  options: { value: string; label: string }[]
  paramKey?: string
}

export function StatusFilter({ options, paramKey = 'status' }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString())
    if (e.target.value) {
      params.set(paramKey, e.target.value)
    } else {
      params.delete(paramKey)
    }
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <select
      defaultValue={searchParams.get(paramKey) ?? ''}
      onChange={handleChange}
      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}
