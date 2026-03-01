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
      style={{
        width: 288,
        minHeight: 132,
        position: 'relative',
        background: '#FFFFFF',
        borderRadius: 16,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
        flexShrink: 0,
        boxSizing: 'border-box',
        overflow: 'hidden',
        padding: '20px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        cursor: onClick ? 'pointer' : undefined,
      }}
      className={className}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            fontSize: 16,
            lineHeight: '24px',
            color: '#374151',
          }}
        >
          {title}
        </span>
        {showArrow && (
          <svg
            width="20"
            height="20"
            viewBox="0 0 12 12"
            fill="none"
            style={{ flexShrink: 0 }}
            aria-hidden
          >
            <path
              d="M4.5 3L8 6.5L4.5 10"
              stroke="#6b7280"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <span
          style={{
            fontFamily: 'Inter, sans-serif',
            fontWeight: 700,
            fontSize: 20,
            lineHeight: '28px',
            color: '#111827',
          }}
        >
          {value}
        </span>
        {percentageChange != null && percentageChange !== '' && (
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 500,
              fontSize: 14,
              lineHeight: '20px',
              color: percentageChange.trim().startsWith('-')
                ? '#dc2626'
                : '#15803D',
            }}
          >
            {percentageChange}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}
