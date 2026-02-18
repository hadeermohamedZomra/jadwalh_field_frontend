import type { ReactNode } from 'react'

export interface StatsCardProps {
  /** Metric label (e.g. "New Leads") */
  title: string
  /** Main numeric value */
  value: string | number
  /** Optional percentage change to show as badge (e.g. "+2%") */
  percentageChange?: string
  /** Whether to show arrow icon next to title */
  showArrow?: boolean
  /** Optional click handler for the card */
  onClick?: () => void
  className?: string
  children?: ReactNode
}

/**
 * Summary stat card: title, large value, optional percentage change badge.
 * Used for dashboard metrics (e.g. New Leads, New Clients).
 */
export function StatsCard({
  title,
  value,
  percentageChange,
  showArrow = false,
  onClick,
  className = '',
  children,
}: StatsCardProps) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`
        bg-white rounded-lg border border-[#3C3C434A] border-[0.5px] shadow-sm
        p-4 min-w-0 flex flex-col gap-1
        ${onClick ? 'cursor-pointer hover:bg-gray-50/50' : ''}
        ${className}
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <span>{title}</span>
          {showArrow && (
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              className="flex-shrink-0 text-gray-500"
              aria-hidden
            >
              <path
                d="M4.5 3L8 6.5L4.5 10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-2xl font-semibold text-gray-900">{value}</span>
        {percentageChange != null && percentageChange !== '' && (
          <span className="text-sm font-medium text-green-600">{percentageChange}</span>
        )}
      </div>
      {children}
    </div>
  )
}
