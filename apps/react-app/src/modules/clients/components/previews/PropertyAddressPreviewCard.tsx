import { useIntl } from 'react-intl'
import { FiMoreHorizontal } from 'react-icons/fi'
import { DropdownMenu } from '@jadwalh-field/ui'
import type { PropertyAddress } from '../../types'

export interface PropertyAddressPreviewCardProps {
  address: PropertyAddress
  onEdit?: (address: PropertyAddress) => void
  onDelete?: (address: PropertyAddress) => void
  /** Validation errors for this address (shown below the card) */
  errors?: string[]
  className?: string
}

export function PropertyAddressPreviewCard({
  address,
  onEdit,
  onDelete,
  errors = [],
  className = '',
}: PropertyAddressPreviewCardProps) {
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'
  const hasActions = !!onEdit || !!onDelete

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`box-border flex h-[160px] min-h-[160px] max-h-[160px] flex-col gap-2 overflow-y-auto rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-3 ${errors.length > 0 ? 'border-red-300' : ''} ${className}`}
      >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14px] leading-[20px] text-[var(--color-text-primary)] truncate">
            {address.title ||
              formatMessage({ id: 'addClient.addressTitleFallback' })}
          </p>
        </div>

        {hasActions && (
          <DropdownMenu
            width={150}
            isRTL={isRTL}
            trigger={
              <button
                type="button"
                className="flex h-[20px] w-[20px] shrink-0 cursor-pointer items-center justify-center rounded p-0 hover:bg-gray-100"
                aria-label={formatMessage({ id: 'addClient.moreActions' })}
              >
                <FiMoreHorizontal
                  className="h-[20px] w-[20px] text-[var(--color-text-primary)]"
                  aria-hidden
                />
              </button>
            }
          >
            {(close) => (
              <div className="py-1">
                {!!onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(address)
                      close()
                    }}
                    className="w-full text-start px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-gray-50 cursor-pointer"
                  >
                    {formatMessage({ id: 'addClient.edit' })}
                  </button>
                )}
                {!!onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(address)
                      close()
                    }}
                    className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                  >
                    {formatMessage({ id: 'addClient.delete' })}
                  </button>
                )}
              </div>
            )}
          </DropdownMenu>
        )}
      </div>

      <div className="min-w-0">
        <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)]">
          {formatMessage({ id: 'addClient.street1LabelCompact' })}
        </p>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-primary)] truncate">
          {address.street || '-'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <div className="min-w-0">
          <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)]">
            {formatMessage({ id: 'addClient.city' })}
          </p>
          <p className="text-[14px] leading-[20px] text-[var(--color-text-primary)] truncate">
            {address.city || '-'}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)]">
            {formatMessage({ id: 'addClient.province' })}
          </p>
          <p className="text-[14px] leading-[20px] text-[var(--color-text-primary)] truncate">
            {address.province || '-'}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)]">
            {formatMessage({ id: 'addClient.shortAddress' })}
          </p>
          <p className="text-[14px] leading-[20px] text-[var(--color-text-primary)] truncate">
            {address.short_address || '-'}
          </p>
        </div>
      </div>
      </div>
      {errors.length > 0 && (
        <ul className="address-preview-error list-none p-0 m-0 text-xs text-red-600 flex flex-col gap-0.5" role="alert">
          {errors.map((msg, i) => (
            <li key={i} className="flex items-start gap-1">
              <span aria-hidden>•</span>
              <span>{msg}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
