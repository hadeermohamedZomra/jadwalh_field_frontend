import { SUMMARY_CARD } from './summaryCardStyles'
import './OverviewStatusCard.css'

/** Vertical padding from SUMMARY_CARD (24px × 2). */
const OVERVIEW_PADDING_Y = 48
/** Title line (20px) + space below (4px). */
const OVERVIEW_TITLE_BLOCK = 24
/** Row: vertical padding (1+1) + 14px text / 20px line-height. */
const OVERVIEW_ROW_PX = 22
const OVERVIEW_ROW_GAP = 4
/** Colored status indicator (design spec). */
const OVERVIEW_STATUS_DOT_PX = 11
const OVERVIEW_STATUS_TEXT_COLOR = '#6B7280'
/** Status row label + count (design spec). */
const OVERVIEW_STATUS_FONT_SIZE_PX = 14

function overviewCardHeightPx(itemCount: number): number {
  if (itemCount <= 0) {
    return SUMMARY_CARD.minHeight
  }
  const listHeight =
    itemCount * OVERVIEW_ROW_PX +
    Math.max(0, itemCount - 1) * OVERVIEW_ROW_GAP
  return OVERVIEW_PADDING_Y + OVERVIEW_TITLE_BLOCK + listHeight
}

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
  minHeight?: number
}

/**
 * Reusable overview list card with status rows (label + count + dot).
 * Same visual style as StatusMetricCard. Height matches content (172px for four rows: 4px gaps between items).
 */
export function OverviewStatusCard({
  title,
  items,
  ariaLabel,
  fullWidth = false,
  className = '',
  minHeight = 0,
}: OverviewStatusCardProps) {
  const cardStyle = fullWidth
    ? { ...SUMMARY_CARD, width: '100%', minWidth: 0, maxWidth: '100%' }
    : SUMMARY_CARD
  const heightPx = minHeight > 0 ? minHeight : overviewCardHeightPx(items.length)
  return (
    <div
      className={`flex flex-col shrink-0 overflow-hidden ${className}`}
      style={{
        ...cardStyle,
        boxSizing: 'border-box',
        height: heightPx,
        minHeight: heightPx,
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
          marginBottom: 4,
        }}
      >
        {title}
      </h3>
      <ul
        className="list-none m-0 p-0 shrink-0"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: OVERVIEW_ROW_GAP,
          paddingBottom: 2,
        }}
      >
        {items.map((item, index) => (
          <li key={item.label + String(item.count) + index}>
            <button
              type="button"
              onClick={item.onClick}
              className={
                item.onClick
                  ? 'overview-status-card__row--interactive w-full flex items-center gap-2 text-left rounded-md transition-[color,text-decoration-color] duration-150 cursor-pointer'
                  : 'w-full flex items-center gap-2 text-left rounded-md cursor-default '
              }
              style={{
                padding: '1px 4px',
                margin: 0,
                border: 'none',
                background: 'transparent',
                fontFamily: 'inherit',
                fontWeight: 400,
                fontSize: OVERVIEW_STATUS_FONT_SIZE_PX,
                lineHeight: '20px',
                // Interactive rows: default color from CSS so :hover color is not beaten by inline styles.
                ...(item.onClick
                  ? { ['--overview-row-hover' as string]: item.dotColor }
                  : { color: OVERVIEW_STATUS_TEXT_COLOR }),
              }}
            >
              <span
                className="rounded-full shrink-0"
                style={{
                  width: OVERVIEW_STATUS_DOT_PX,
                  height: OVERVIEW_STATUS_DOT_PX,
                  backgroundColor: item.dotColor,
                }}
                aria-hidden
              />
              <span
                style={{
                  fontSize: OVERVIEW_STATUS_FONT_SIZE_PX,
                  lineHeight: '20px',
                }}
              >
                {item.label} ({item.count})
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
