import { useIntl } from 'react-intl'
import { FiMapPin } from 'react-icons/fi'
import { StatusBadge } from '@jadwalh-field/ui'
import type { Client } from '../../types'

export interface ClientCardProps {
  client: Client
  onClick?: (client: Client) => void
  className?: string
}

/** Parse API date: supports DD/MM/YYYY and ISO strings */
function parseDate(dateStr: string): Date | null {
  const s = String(dateStr).trim()
  if (!s) return null
  // API returns "25/02/2026" (DD/MM/YYYY)
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)
  if (dmy) {
    const [, day, month, year] = dmy
    const d = new Date(Number(year), Number(month) - 1, Number(day))
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatCreatedAtDate(dateStr: string): string {
  if (dateStr == null || String(dateStr).trim() === '') {
    return '—'
  }
  try {
    const d = parseDate(dateStr)
    if (!d) return '—'
    return d.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

export function ClientCard({ client, onClick, className = '' }: ClientCardProps) {
  const intl = useIntl()

  const addressLabel =
    client.addressCount === 1
      ? intl.formatMessage({ id: 'clients.oneAddress' })
      : intl.formatMessage({ id: 'clients.addresses' }, { count: client.addressCount })

  return (
    <article
      role={onClick ? 'button' : undefined}
      onClick={onClick ? () => onClick(client) : undefined}
      className={`
        relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        w-full min-h-[130px]
        p-4 flex flex-col gap-2 text-left overflow-hidden
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <StatusBadge
          status={client.status}
          label={client.statusLabel}
        />
        <span className="text-xs text-gray-500 flex-shrink-0">
          {intl.formatMessage({ id: 'clients.lastActiveAt' })}{' '}
          {formatCreatedAtDate(client.lastActiveAt)}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-gray-900 truncate">{client.name}</h3>
        {client.subtitle && (
          <p className="text-xs text-gray-500 truncate">{client.subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-4 text-xs text-gray-500 mt-auto">
        <span className="flex items-center gap-1.5">
          <FiMapPin className="flex-shrink-0 text-gray-400" size={14} />
          {addressLabel}
        </span>
      </div>
    </article>
  )
}
