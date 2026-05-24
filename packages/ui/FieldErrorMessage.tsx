import { BsInfoCircle } from 'react-icons/bs'

export interface FieldErrorMessageProps {
  /** Error message text or array of messages (rendered as ul/li) */
  message: React.ReactNode | React.ReactNode[]
  /** Optional class name for the wrapper (e.g. mt-1, text-center) */
  className?: string
  /** Optional role for accessibility (e.g. alert) */
  role?: string
  /** Matches react-hook-form field name for scroll-to-error helpers. */
  fieldName?: string
}

const errorRed = '#dc2626' // red-600, so error message is always visibly red

/**
 * Displays a validation error message with a circular "i" icon in red.
 * Uses ul/li for valid list structure. Use with react-hook-form ErrorMessage render prop.
 */
export function FieldErrorMessage({
  message,
  className = '',
  role = 'alert',
  fieldName,
}: FieldErrorMessageProps) {
  const items = Array.isArray(message) ? message : [message]
  return (
    <ul
      data-rhf-field-error=""
      {...(fieldName ? { 'data-field-name': fieldName } : {})}
      className={`text-xs list-none p-0 m-0 flex flex-col gap-0.5 ${className}`}
      style={{ color: errorRed }}
      role={role}
    >
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-1">
          <BsInfoCircle className="shrink-0 size-3.5" style={{ color: errorRed }} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  )
}
