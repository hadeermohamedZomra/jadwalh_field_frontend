import type { ReactNode } from 'react'
import { SUMMARY_CARD } from './summaryCardStyles'

export interface StatusMetricCardProps {
  /** Card title (e.g. "New Leads", "Pending") */
  title: string
  /** Main numeric or string value */
  value: string | number
  /** Optional percentage change (e.g. "+2%") */
  percentageChange?: string
  /** Show arrow icon next to title */
  showArrow?: boolean
  /** Click handler for the card */
  onClick?: () => void
  className?: string
  children?: ReactNode
}

/**
 * Reusable status/metric summary card. Same visual style as OverviewStatusCard.
 * Use for dashboard metrics (e.g. New Leads, Pending, In Progress).
 */
export function StatusMetricCard({
  title,
  value,
  percentageChange,
  showArrow = false,
  onClick,
  className = '',
  children,
}: StatusMetricCardProps) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{
        ...SUMMARY_CARD,
        position: 'relative',
        flexShrink: 0,
        boxSizing: 'border-box',
        overflow: 'hidden',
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
        <span style={SUMMARY_CARD.title}>{title}</span>
        {showArrow && (
          <svg
            width="20"
            height="20"
            viewBox="0 0 12 12"
            fill="none"
            style={{ flexShrink: 0 }}
            aria-hidden
            className="rtl:rotate-180"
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
