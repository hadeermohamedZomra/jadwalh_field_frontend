import type { ReactNode } from 'react'
import { FiMapPin, FiMail } from 'react-icons/fi'
import { StatusBadge } from './StatusBadge'
import type { StatusBadgeStatus } from './StatusBadge'

/** Parse date: supports DD/MM/YYYY and ISO strings */
function parseDate(dateStr: string): Date | null {
  const s = String(dateStr).trim()
  if (!s) return null
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)
  if (dmy) {
    const [, day, month, year] = dmy
    const d = new Date(Number(year), Number(month) - 1, Number(day))
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatLastActiveDate(dateStr: string): string {
  if (dateStr == null || String(dateStr).trim() === '') return '—'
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
  /** Optional actions (e.g. three-dots dropdown) rendered in header row after "Last active at". Clicks are stopped from propagating to card. */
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
  /** Formatted request date (e.g. "Mar 9, 2026") */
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

  const formattedDate = formatLastActiveDate(lastActiveAt)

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
            {variant === 'request' && (props as ListingItemCardRequestProps).requestedDate != null
              ? (props as ListingItemCardRequestProps).requestedLabel != null
                ? `${(props as ListingItemCardRequestProps).requestedLabel} ${(props as ListingItemCardRequestProps).requestedDate}`
                : (props as ListingItemCardRequestProps).requestedDate
              : `${lastActiveLabel} ${formattedDate}`}
          </span>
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
          <div className="flex items-center gap-4 mt-auto">
            <span
              className="flex items-center gap-1.5"
              style={{ color: '#6B7280', fontSize: 12 }}
            >
              <FiMapPin className="shrink-0 mb-[2px]" size={12} aria-hidden />
              {props.addressLabel}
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
