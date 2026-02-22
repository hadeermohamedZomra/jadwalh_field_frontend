import { useIntl } from 'react-intl'
import { StatsCard } from '@jadwalh-field/ui'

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
      className={`relative flex flex-nowrap gap-4 items-stretch overflow-x-auto ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: 'clients.statsSummary' })}
    >
      <StatsCard
        title={intl.formatMessage({ id: 'clients.newLeads' })}
        value={newLeadsCount}
        percentageChange={newLeadsChange}
        showArrow
        onClick={onNewLeadsClick}
      />
      <StatsCard
        title={intl.formatMessage({ id: 'clients.newClients' })}
        value={newClientsCount}
        percentageChange={newClientsChange}
        showArrow
        onClick={onNewClientsClick}
      />
      <StatsCard
        title={intl.formatMessage({ id: 'clients.totalNewClients' })}
        value={totalNewClientsCount}
        percentageChange={totalNewClientsChange}
        onClick={onTotalNewClientsClick}
      />
    </div>
  )
}
