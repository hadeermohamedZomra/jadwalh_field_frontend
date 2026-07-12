import type { ReactNode } from 'react'

export interface EmptyStateProps {
  /** Main empty state message. */
  message: string
  /** Optional secondary hint text shown below the message. */
  hint?: string
  /** Optional icon rendered above the message. */
  icon?: ReactNode
  /** Optional action element (e.g. a CTA button) shown below the hint. */
  action?: ReactNode
  /** Additional Tailwind classes merged onto the root container. */
  className?: string
}

/**
 * Empty state placeholder shown when a list or collection has no items.
 *
 * @example
 * // Basic usage
 * <EmptyState message="No clients yet" />
 *
 * @example
 * // With hint and action
 * <EmptyState
 *   message="No clients yet"
 *   hint="Add your first client to get started."
 *   action={<Button onClick={addClient}>Add Client</Button>}
 * />
 */
export function EmptyState({
  message,
  hint,
  icon,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center ${className}`}
    >
      {icon && (
        <div className="mb-4 text-gray-400">
          {icon}
        </div>
      )}
      <p className="text-base font-medium text-gray-700">
        {message}
      </p>
      {hint && (
        <p className="mt-2 max-w-md text-sm text-gray-500">
          {hint}
        </p>
      )}
      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}
    </div>
  )
}
