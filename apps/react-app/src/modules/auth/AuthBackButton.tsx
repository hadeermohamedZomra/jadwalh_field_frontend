import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { HiArrowLeft, HiArrowRight } from 'react-icons/hi2'
import { SyncfusionButton } from '@jadwalh-field/ui'

interface AuthBackButtonProps {
  /** Path to navigate when clicked */
  to: string
  /** Optional class name for the wrapper */
  className?: string
  /** Optional callback invoked before navigating */
  onClick?: () => void
}

/**
 * Back button with arrow: left in LTR (English), right in RTL (Arabic).
 * Same bordered style as cancel/outline button. Renders on the same line as the step title, before it.
 */
export function AuthBackButton({ to, className = '', onClick }: AuthBackButtonProps) {
  const navigate = useNavigate()
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'

  return (
    <SyncfusionButton
      type="button"
      variant="outline"
      onClick={() => { onClick?.(); navigate(to) }}
      className={`shrink-0 ${className}`}
      aria-label={formatMessage({ id: 'auth.back' })}
    >
      {isRTL ? (
        <HiArrowRight className="size-4" aria-hidden />
      ) : (
        <HiArrowLeft className="size-4" aria-hidden />
      )}
    </SyncfusionButton>
  )
}
