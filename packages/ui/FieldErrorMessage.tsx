import { BsInfoCircle } from 'react-icons/bs'

export interface FieldErrorMessageProps {
  /** Error message text */
  message: React.ReactNode
  /** Optional class name for the wrapper (e.g. mt-1, text-center) */
  className?: string
  /** Optional role for accessibility (e.g. alert) */
  role?: string
}

const errorRed = '#dc2626' // red-600, so error message is always visibly red

/**
 * Displays a validation error message with a circular "i" icon in red.
 * Use with react-hook-form ErrorMessage render prop.
 */
export function FieldErrorMessage({ message, className = '', role }: FieldErrorMessageProps) {
  return (
    <p
      className={`text-xs flex items-center gap-1 ${className}`}
      style={{ color: errorRed }}
      role={role}
    >
      <BsInfoCircle className="shrink-0 size-3.5" style={{ color: errorRed }} aria-hidden />
      {message}
    </p>
  )
}
