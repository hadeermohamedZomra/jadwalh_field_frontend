export type StatusBadgeStatus =
  | 'lead'
  | 'client'
  | 'archived'
  | 'inactive' // status_key 0
  | 'active' // status_key 1
  | 'pending' // status_key 2
  | 'blocked' // status_key 3

export interface StatusBadgeProps {
  status: StatusBadgeStatus
  /** Optional override for displayed label */
  label?: string
  className?: string
}

/** Design order: 1 warm, 2 indigo, 3 neutral (archived), 4 success. */
const BADGE_BACKGROUNDS = ['#FFEDD5', '#EFEEFF', '#E5E7EB', '#DCFCE7'] as const
const BADGE_FOREGROUNDS = ['#C2410C', '#4F46E5', '#6B7280', '#15803D'] as const

const THIRD_BADGE = {
  backgroundColor: BADGE_BACKGROUNDS[2],
  color: BADGE_FOREGROUNDS[2],
} as const

/** BG + foreground (text + dot share the same color). */
const statusConfig: Record<StatusBadgeStatus, { backgroundColor: string; color: string }> = {
  lead: {
    backgroundColor: BADGE_BACKGROUNDS[1],
    color: BADGE_FOREGROUNDS[1],
  },
  client: {
    backgroundColor: BADGE_BACKGROUNDS[3],
    color: BADGE_FOREGROUNDS[3],
  },
  archived: THIRD_BADGE,
  inactive: THIRD_BADGE,
  active: {
    backgroundColor: BADGE_BACKGROUNDS[3],
    color: BADGE_FOREGROUNDS[3],
  },
  pending: {
    backgroundColor: BADGE_BACKGROUNDS[0],
    color: BADGE_FOREGROUNDS[0],
  },
  /** Same neutral treatment as archived (restricted / not active). */
  blocked: THIRD_BADGE,
}

const defaultLabels: Record<StatusBadgeStatus, string> = {
  lead: 'Lead',
  client: 'Client',
  archived: 'Archived',
  inactive: 'Inactive',
  active: 'Active',
  pending: 'Pending',
  blocked: 'Blocked',
}

/**
 * Small pill badge with colored dot and status label.
 * Dot and label use the same foreground color; background is a soft tint per status.
 */
export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const config = statusConfig[status]
  const text = label ?? defaultLabels[status]

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${className}`}
      style={{
        padding: '3px 6px',
        borderRadius: '6px',
        backgroundColor: config.backgroundColor,
        color: config.color,
      }}
      role="status"
    >
      <span
        className="rounded-full shrink-0"
        style={{
          width: 8,
          height: 8,
          backgroundColor: 'currentColor',
        }}
        aria-hidden
      />
      {text}
    </span>
  )
}
