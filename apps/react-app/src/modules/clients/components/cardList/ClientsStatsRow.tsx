import { useIntl } from 'react-intl'
import { StatusMetricCard } from '@jadwalh-field/ui'

export interface ClientsStatsRowProps {
  newLeadsCount?: number
  newClientsCount?: number
  totalNewClientsCount?: number
  newLeadsChange?: string
  newClientsChange?: string
  totalNewClientsChange?: string
  onNewLeadsClick?: () => void
  onNewClientsClick?: () => void
  onTotalNewClientsClick?: () => void
  className?: string
}

export function ClientsStatsRow({
  newLeadsCount = 0,
  newClientsCount = 0,
  totalNewClientsCount = 0,
  newLeadsChange,
  newClientsChange,
  totalNewClientsChange,
  onNewLeadsClick,
  onNewClientsClick,
  onTotalNewClientsClick,
  className = '',
}: ClientsStatsRowProps) {
  const intl = useIntl()

  return (
    <div
      className={`relative flex flex-wrap gap-4 items-stretch ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: 'clients.statsSummary' })}
    >
      <StatusMetricCard
        title={intl.formatMessage({ id: 'clients.newLeads' })}
        value={newLeadsCount}
        percentageChange={newLeadsChange}
        showArrow
        onClick={onNewLeadsClick}
      />
      <StatusMetricCard
        title={intl.formatMessage({ id: 'clients.totalClient' })}
        value={newClientsCount}
        percentageChange={newClientsChange}
        showArrow
        onClick={onNewClientsClick}
      />
      <StatusMetricCard
        title={intl.formatMessage({ id: 'clients.totalNewClients' })}
        value={totalNewClientsCount}
        percentageChange={totalNewClientsChange}
        onClick={onTotalNewClientsClick}
      />
    </div>
  )
}
