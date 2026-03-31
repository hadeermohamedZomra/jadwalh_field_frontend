import type { ReactNode } from 'react'
import { FiCalendar, FiMapPin, FiMail } from 'react-icons/fi'
import { StatusBadge } from './StatusBadge'
import type { StatusBadgeStatus } from './StatusBadge'

/** Show API date/time strings as returned (no locale formatting). */
function rawLastActiveOrDash(dateStr: string): string {
  const s = String(dateStr ?? '').trim()
  return s === '' ? '—' : s
}

/** Shared props for both variants */
interface ListingItemCardBase {
  status: StatusBadgeStatus
  statusLabel: string
  lastActiveAt: string
  /** Resolved label for "Last active at" (caller provides i18n string) */
  lastActiveLabel: string
  onClick?: () => void
  className?: string
}

/** Client list item: name, optional subtitle, address label, optional actions menu */
export interface ListingItemCardClientProps extends ListingItemCardBase {
  variant: 'client'
  name: string
  subtitle?: string
  addressLabel: string
  /** Optional actions (e.g. three-dots dropdown) in the header row. Clicks are stopped from propagating to card. */
  actions?: ReactNode
}

/** Request list item: client name, optional company, request title, property (street+city+province), requested date, code, client email, relative time */
export interface ListingItemCardRequestProps extends ListingItemCardBase {
  variant: 'request'
  clientName: string
  companyName?: string
  requestTitle: string
  /** Property address: street + city + Province */
  location?: string
  /** Request code (e.g. #J53534) */
  code?: string
  /** Client email */
  clientEmail?: string
  /** Label for "Requested" (i18n) */
  requestedLabel?: string
  /** Request created_at from API, shown as-is (e.g. same string as backend) */
  requestedDate?: string
  /** Relative time (e.g. "1 min ago") - shown in header when provided */
  relativeTime?: string
}

export type ListingItemCardProps = ListingItemCardClientProps | ListingItemCardRequestProps

/**
 * Unified listing item card for clients and requests.
 * Use variant 'client' or 'request' with the corresponding props for type-safe usage.
 */
export function ListingItemCard(props: ListingItemCardProps) {
  const {
    variant,
    status,
    statusLabel,
    lastActiveAt,
    lastActiveLabel,
    onClick,
    className = '',
  } = props

  const lastActiveDisplay = rawLastActiveOrDash(lastActiveAt)

  return (
    <article
      role={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`
        relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        w-full min-h-[140px]
        p-4 flex flex-col gap-2 text-left overflow-hidden
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
        <div className="shrink-0 min-w-0">
          <StatusBadge
            status={status}
            label={statusLabel}
            className={
              variant === 'client'
                ? 'min-h-[24px] min-w-[55px] justify-center'
                : ''
            }
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1 justify-end">
          {variant === 'request' && (
            <span
              className="truncate min-w-0"
              style={{
                fontSize: 12,
                lineHeight: '18px',
                letterSpacing: 0,
                color: '#6B7280',
                marginTop: '2px',
              }}
            >
              {(() => {
                const req = props as ListingItemCardRequestProps
                const requestedRaw =
                  req.requestedDate != null
                    ? rawLastActiveOrDash(req.requestedDate)
                    : null
                if (requestedRaw != null) {
                  return req.requestedLabel != null
                    ? `${req.requestedLabel} ${requestedRaw}`
                    : requestedRaw
                }
                return `${lastActiveLabel} ${lastActiveDisplay}`
              })()}
            </span>
          )}
          {variant === 'client' && (props as ListingItemCardClientProps).actions != null && (
            <div
              className="shrink-0 flex items-center"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              role="presentation"
            >
              {(props as ListingItemCardClientProps).actions}
            </div>
          )}
        </div>
      </div>

      {variant === 'client' ? (
        <>
          <div className="flex flex-col gap-0.5">
            <h3
              className="truncate font-semibold"
              style={{
                fontSize: 14,
                lineHeight: '20px',
                letterSpacing: 0,
                color: '#111827',
              }}
            >
              {props.name}
            </h3>
            {props.subtitle && (
              <p className="text-xs text-gray-500 truncate">{props.subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-4 mt-auto min-w-0 flex-wrap">
            <span
              className="flex min-w-0 items-center gap-1.5"
              style={{ color: '#6B7280', fontSize: 12 }}
              aria-label={`${lastActiveLabel} ${lastActiveDisplay}`}
            >
              <FiCalendar className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">{lastActiveDisplay}</span>
            </span>
            <span
              className="flex min-w-0 items-center gap-1.5"
              style={{ color: '#6B7280', fontSize: 12 }}
            >
              <FiMapPin className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">{props.addressLabel}</span>
            </span>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <h3 className="text-base font-semibold text-gray-900 truncate">
              {props.clientName}
            </h3>
            {(props.requestTitle ?? '').trim() !== '' && (
              <p className="text-sm text-gray-500 truncate">{props.requestTitle}</p>
            )}
            {props.companyName && (
              <p className="text-sm text-gray-600 truncate">{props.companyName}</p>
            )}
            {props.location && (
              <p className="text-sm text-gray-500 truncate min-w-0">{props.location}</p>
            )}
          </div>
          {props.clientEmail && (
            <div
              className="flex items-center gap-1.5 shrink-0 min-w-0"
              style={{ color: '#6B7280', fontSize: 12 }}
            >
              <FiMail className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">{props.clientEmail}</span>
            </div>
          )}
        </>
      )}
    </article>
  )
}
