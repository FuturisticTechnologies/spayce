type Variant = 'green' | 'red' | 'yellow' | 'blue' | 'gray' | 'purple'

const styles: Record<Variant, string> = {
  green:  'bg-green-100 text-green-800',
  red:    'bg-red-100 text-red-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  blue:   'bg-blue-100 text-blue-800',
  gray:   'bg-gray-100 text-gray-700',
  purple: 'bg-purple-100 text-purple-800',
}

export function Badge({ label, variant }: { label: string; variant: Variant }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[variant]}`}>
      {label}
    </span>
  )
}

export function statusBadge(status: string) {
  const map: Record<string, { label: string; variant: Variant }> = {
    active:      { label: 'Active',      variant: 'green'  },
    draft:       { label: 'Draft',       variant: 'gray'   },
    closed:      { label: 'Closed',      variant: 'gray'   },
    open:        { label: 'Open',        variant: 'blue'   },
    cancelled:   { label: 'Cancelled',   variant: 'red'    },
    pending:     { label: 'Pending',     variant: 'yellow' },
    reviewed:    { label: 'Reviewed',    variant: 'green'  },
    dismissed:   { label: 'Dismissed',   variant: 'gray'   },
    verified:    { label: 'Verified',    variant: 'green'  },
    unverified:  { label: 'Unverified',  variant: 'gray'   },
    rejected:    { label: 'Rejected',    variant: 'red'    },
    sender:      { label: 'Sender',      variant: 'blue'   },
    traveler:    { label: 'Traveler',    variant: 'purple' },
    admin:       { label: 'Admin',       variant: 'red'    },
    suspended:   { label: 'Suspended',   variant: 'red'    },
    apple:       { label: 'iOS',         variant: 'blue'   },
    google:      { label: 'Android',     variant: 'green'  },
    space:       { label: 'Space',       variant: 'purple' },
    request:     { label: 'Request',     variant: 'blue'   },
  }
  const cfg = map[status] ?? { label: status, variant: 'gray' as Variant }
  return <Badge label={cfg.label} variant={cfg.variant} />
}
