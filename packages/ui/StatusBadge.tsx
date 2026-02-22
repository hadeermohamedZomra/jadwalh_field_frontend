export type StatusBadgeStatus = 'lead' | 'client' | 'archived'

export interface StatusBadgeProps {
  status: StatusBadgeStatus
  /** Optional override for displayed label */
  label?: string
  className?: string
}

const statusConfig: Record<
  StatusBadgeStatus,
  { dotColor: string; bgClass: string; textClass: string }
> = {
  lead: {
    dotColor: '#dc2626',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
  },
  client: {
    dotColor: '#16a34a',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
  },
  archived: {
    dotColor: '#6b7280',
    bgClass: 'bg-gray-100',
    textClass: 'text-gray-600',
  },
}

const defaultLabels: Record<StatusBadgeStatus, string> = {
  lead: 'Lead',
  client: 'Client',
  archived: 'Archived',
}

/**
 * Small pill badge with colored dot and status label.
 * Variants: lead (red), client (green), archived (gray).
 */
export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const config = statusConfig[status]
  const text = label ?? defaultLabels[status]

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 text-xs font-medium
        ${config.bgClass} ${config.textClass}
        ${className}
      `}
      style={{ padding: '3px 6px', borderRadius: '6px' }}
      role="status"
    >
      <span
        className="rounded-full flex-shrink-0"
        style={{
          width: 6,
          height: 6,
          backgroundColor: config.dotColor,
        }}
        aria-hidden
      />
      {text}
    </span>
  )
}
