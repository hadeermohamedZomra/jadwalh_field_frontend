import { useIntl } from 'react-intl'
import { FiSearch } from 'react-icons/fi'
import { SyncfusionSelect, SyncfusionInput } from '@jadwalh-field/ui'
import type { SelectOption } from '@jadwalh-field/ui'
import type { ClientStatus } from '../types'

export interface ClientsFilterToolbarProps {
  totalCount: number
  dateValue?: string
  statusValue?: ClientStatus | ''
  searchValue?: string
  onDateChange?: (value: string) => void
  onStatusChange?: (value: ClientStatus | '') => void
  onSearchChange?: (value: string) => void
  dateOptions?: SelectOption[]
  statusOptions?: SelectOption[]
  className?: string
}

const defaultDateOptions: SelectOption[] = [
  { value: '', text: 'All time' },
  { value: 'today', text: 'Today' },
  { value: 'week', text: 'This week' },
  { value: 'month', text: 'This month' },
  { value: 'year', text: 'This year' },
]

export function ClientsFilterToolbar({
  totalCount,
  dateValue = '',
  statusValue = '',
  searchValue = '',
  onDateChange,
  onStatusChange,
  onSearchChange,
  dateOptions = defaultDateOptions,
  statusOptions,
  className = '',
}: ClientsFilterToolbarProps) {
  const intl = useIntl()

  const defaultStatusOptions: SelectOption[] = [
    { value: '', text: intl.formatMessage({ id: 'clients.statusAll' }) },
    { value: 'lead', text: intl.formatMessage({ id: 'clients.lead' }) },
    { value: 'client', text: intl.formatMessage({ id: 'clients.client' }) },
    { value: 'archived', text: intl.formatMessage({ id: 'clients.archived' }) },
  ]

  const options = statusOptions ?? defaultStatusOptions

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-sm font-medium text-gray-700">
        {intl.formatMessage({ id: 'clients.allClients' })}{' '}
        <span className="text-gray-500">({totalCount})</span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-[140px]">
          <SyncfusionSelect
            placeholder={intl.formatMessage({ id: 'clients.date' })}
            dataSource={dateOptions}
            value={dateValue}
            change={(e: any) => onDateChange?.(e.value ?? '')}
            fullWidth
          />
        </div>
        <div className="w-[140px]">
          <SyncfusionSelect
            placeholder={intl.formatMessage({ id: 'clients.status' })}
            dataSource={options}
            value={statusValue}
            change={(e: any) => onStatusChange?.(e.value ?? '')}
            fullWidth
          />
        </div>
        <div className="relative w-[200px]">
          <SyncfusionInput
            placeholder={intl.formatMessage({ id: 'clients.search' })}
            value={searchValue}
            change={(e: any) => onSearchChange?.(e.value ?? '')}
            fullWidth
            className="[&_.e-input-group]:pr-9!"
          />
          <FiSearch
            className="absolute top-1/2 -translate-y-1/2 right-3 text-gray-400 pointer-events-none"
            size={18}
            aria-hidden
          />
        </div>
      </div>
    </div>
  )
}
