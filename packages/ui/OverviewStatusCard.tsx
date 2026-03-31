import { SUMMARY_CARD } from './summaryCardStyles'

export interface OverviewStatusItem {
  /** Display label (e.g. "New", "Assessment complete") */
  label: string
  count: number
  dotColor: string
  onClick?: () => void
}

export interface OverviewStatusCardProps {
  /** Card title (e.g. "Overview") */
  title: string
  items: OverviewStatusItem[]
  /** Optional accessibility label for the card region */
  ariaLabel?: string
  /** Stretch to container width (e.g. equal columns in a dashboard row). */
  fullWidth?: boolean
  className?: string
}

/**
 * Reusable overview list card with status rows (label + count + dot).
 * Same visual style as StatusMetricCard. Title: 16px, weight 500; 8px below title; 4px between rows.
 */
export function OverviewStatusCard({
  title,
  items,
  ariaLabel,
  fullWidth = false,
  className = '',
}: OverviewStatusCardProps) {
  const cardStyle = fullWidth
    ? { ...SUMMARY_CARD, width: '100%', minWidth: 0, maxWidth: '100%' }
    : SUMMARY_CARD
  return (
    <div
      className={`flex flex-col shrink-0 overflow-hidden ${className}`}
      style={{
        ...cardStyle,
        boxSizing: 'border-box',
      }}
      role="region"
      aria-label={ariaLabel ?? title}
    >
      <h3
        className="shrink-0"
        style={{
          ...SUMMARY_CARD.title,
          lineHeight: '20px',
          margin: 0,
          marginBottom: 8,
        }}
      >
        {title}
      </h3>
      <ul
        className="list-none m-0 p-0 shrink-0"
        style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
      >
        {items.map((item, index) => (
          <li key={item.label + String(item.count) + index}>
            <button
              type="button"
              onClick={item.onClick}
              className={
                item.onClick
                  ? 'w-full flex items-center gap-2 text-left rounded-md transition-colors cursor-pointer hover:bg-gray-50'
                  : 'w-full flex items-center gap-2 text-left rounded-md cursor-default'
              }
              style={{
                padding: '2px 4px',
                margin: 0,
                border: 'none',
                background: 'transparent',
                fontFamily: 'inherit',
                fontWeight: 400,
                fontSize: 14,
                lineHeight: '20px',
                color: '#374151',
              }}
            >
              <span
                className="rounded-full shrink-0"
                style={{
                  width: 8,
                  height: 8,
                  backgroundColor: item.dotColor,
                }}
                aria-hidden
              />
              <span>
                {item.label} ({item.count})
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
