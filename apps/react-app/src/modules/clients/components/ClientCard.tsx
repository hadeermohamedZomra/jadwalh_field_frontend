import { useIntl } from 'react-intl'
import { FiClock, FiMapPin } from 'react-icons/fi'
import { StatusBadge } from '@jadwalh-field/ui'
import type { Client } from '../types'

export interface ClientCardProps {
  client: Client
  onClick?: (client: Client) => void
  className?: string
}

function formatLastActiveDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  } catch {
    return dateStr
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
        bg-white rounded-lg border border-[#3C3C434A] border-[0.5px] shadow-sm
        p-4 flex flex-col gap-3 text-left
        ${onClick ? 'cursor-pointer hover:bg-gray-50/50' : ''}
        ${className}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1" />
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <StatusBadge
            status={client.status}
            label={intl.formatMessage({ id: `clients.${client.status}` })}
          />
          <span className="text-xs text-gray-500">
            {intl.formatMessage({ id: 'clients.lastActiveAt' })}{' '}
            {formatLastActiveDate(client.lastActiveAt)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        <h3 className="font-semibold text-gray-900 truncate">{client.name}</h3>
        {client.subtitle && (
          <p className="text-sm text-gray-500 truncate">{client.subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-500 mt-auto">
        <span className="flex items-center gap-1.5">
          <FiClock className="flex-shrink-0 text-gray-400" size={14} />
          {client.lastActivityLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <FiMapPin className="flex-shrink-0 text-gray-400" size={14} />
          {addressLabel}
        </span>
      </div>
    </article>
  )
}
