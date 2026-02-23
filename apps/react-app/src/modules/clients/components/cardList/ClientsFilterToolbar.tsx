import { useIntl } from 'react-intl'
import { FilterSelect, FilterSearchInput, FilterDatePicker } from '@jadwalh-field/ui'
import type { FilterSelectOption } from '@jadwalh-field/ui'
import type { ClientStatus } from '../../types'

export interface ClientsFilterToolbarProps {
  totalCount: number
  dateValue?: string
  statusValue?: ClientStatus | ''
  searchValue?: string
  onDateChange?: (value: string) => void
  onStatusChange?: (value: ClientStatus | '') => void
  onSearchChange?: (value: string) => void
  statusOptions?: FilterSelectOption[]
  className?: string
}

export function ClientsFilterToolbar({
  totalCount,
  dateValue = '',
  statusValue = '',
  searchValue = '',
  onDateChange,
  onStatusChange,
  onSearchChange,
  statusOptions,
  className = '',
}: ClientsFilterToolbarProps) {
  const intl = useIntl()

  const defaultStatusOptions: FilterSelectOption[] = [
    { value: '', label: intl.formatMessage({ id: 'clients.statusAll' }) },
    { value: 'lead', label: intl.formatMessage({ id: 'clients.lead' }) },
    { value: 'client', label: intl.formatMessage({ id: 'clients.client' }) },
    { value: 'archived', label: intl.formatMessage({ id: 'clients.archived' }) },
  ]

  const resolvedStatusOptions = statusOptions ?? defaultStatusOptions

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 ${className}`}>
      <h2 className="text-sm font-medium text-gray-700">
        {intl.formatMessage({ id: 'clients.allClients' })}{' '}
        <span className="text-gray-500">({totalCount})</span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDatePicker
          value={dateValue}
          onChange={(value) => onDateChange?.(value)}
          placeholder={intl.formatMessage({ id: 'clients.date' })}
        />
        <FilterSelect
          options={resolvedStatusOptions}
          value={statusValue}
          onChange={(value) => onStatusChange?.(value as ClientStatus | '')}
          placeholder={intl.formatMessage({ id: 'clients.status' })}
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: 'clients.search' })}
          className="w-[240px]"
        />
      </div>
    </div>
  )
}
