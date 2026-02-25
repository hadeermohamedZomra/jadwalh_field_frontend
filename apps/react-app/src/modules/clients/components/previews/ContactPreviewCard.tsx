import { useIntl } from 'react-intl'
import { FiMoreHorizontal, FiUser } from 'react-icons/fi'
import { DropdownMenu } from '@jadwalh-field/ui'
import type { ClientContact } from '../../types'

export interface ContactPreviewCardProps {
  contact: ClientContact
  onEdit?: (contact: ClientContact) => void
  onDelete?: (contact: ClientContact) => void
  className?: string
}

export function ContactPreviewCard({
  contact,
  onEdit,
  onDelete,
  className = '',
}: ContactPreviewCardProps) {
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'
  const hasActions = !!onEdit || !!onDelete

  return (
    <div
      className={`rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-3 flex items-start justify-between gap-3 ${className}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <FiUser className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" />
          <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)] truncate">
            {[contact.first_name, contact.last_name].filter(Boolean).join(' ')}
          </p>
        </div>
        <p className="text-[14px] font-medium text-[var(--color-text-primary)] truncate mt-1">
          {[contact.phone_country_code, contact.phone_national_number].filter(Boolean).join(' ') || '-'}
        </p>
      </div>

      {hasActions && (
        <DropdownMenu
          width={150}
          isRTL={isRTL}
          trigger={
            <button
              type="button"
              className="p-1 hover:bg-gray-100 rounded cursor-pointer mt-0.5"
              aria-label={formatMessage({ id: 'addClient.moreActions' })}
            >
              <FiMoreHorizontal
                size={18}
                className="text-[var(--color-text-primary)]"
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
                    onEdit(contact)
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
                    onDelete(contact)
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
  )
}
