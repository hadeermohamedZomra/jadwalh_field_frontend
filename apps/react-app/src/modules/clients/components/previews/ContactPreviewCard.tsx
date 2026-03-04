import { useIntl } from 'react-intl'
import { HiOutlineUser, HiOutlineEllipsisHorizontal } from 'react-icons/hi2'
import { DropdownMenu } from '@jadwalh-field/ui'
import type { ClientContact } from '../../types'

export interface ContactPreviewCardProps {
  contact: ClientContact
  onEdit?: (contact: ClientContact) => void
  onDelete?: (contact: ClientContact) => void
  /** Validation errors for this contact (shown below the card) */
  errors?: string[]
  className?: string
}

export function ContactPreviewCard({
  contact,
  onEdit,
  onDelete,
  errors = [],
  className = '',
}: ContactPreviewCardProps) {
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'
  const hasActions = !!onEdit || !!onDelete

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A] ${errors.length > 0 ? 'border-red-300' : ''} ${className}`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <HiOutlineUser className="w-4 h-4 text-[#6B7280]" />
            <p className="text-sm text-[#6B7280] truncate">
              {[contact.first_name, contact.last_name].filter(Boolean).join(' ')}
            </p>
          </div>
          <p className="text-sm font-medium text-[#111827] mt-0.5">
            {[contact.phone_country_code, contact.phone_national_number].filter(Boolean).join(' ') || '-'}
          </p>
        </div>
        {hasActions && (
          <DropdownMenu
            width={128}
            isRTL={isRTL}
            trigger={
              <button
                type="button"
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer shrink-0"
                aria-label={formatMessage({ id: 'addClient.moreActions' })}
              >
                <HiOutlineEllipsisHorizontal className="w-5 h-5" />
              </button>
            }
          >
            {(close) => (
              <>
                {!!onEdit && (
                  <button
                    type="button"
                    onClick={() => { onEdit(contact); close() }}
                    className="w-full text-start px-3 py-1.5 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                  >
                    {formatMessage({ id: 'addClient.edit' })}
                  </button>
                )}
                {!!onDelete && (
                  <button
                    type="button"
                    onClick={() => { onDelete(contact); close() }}
                    className="w-full text-start px-3 py-1.5 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                  >
                    {formatMessage({ id: 'addClient.delete' })}
                  </button>
                )}
              </>
            )}
          </DropdownMenu>
        )}
      </div>
      {errors.length > 0 && (
        <ul className="contact-preview-error list-none p-0 m-0 text-xs text-red-600 flex flex-col gap-0.5" role="alert">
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
