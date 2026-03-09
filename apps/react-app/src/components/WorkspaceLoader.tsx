import { useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'

/** Max fake progress (stays here until real completion). */
const FAKE_PROGRESS_CAP = 99
/** Time constant: progress approaches cap in ~6–8s. */
const PROGRESS_DURATION_MS = 3000
/** How long to animate from current progress to 100% when provisioning is ready. */
const COMPLETE_ANIMATION_MS = 300
/** How long to show 100% before calling onComplete (redirect). */
const COMPLETE_HOLD_MS = 500

export interface WorkspaceLoaderProps {
  /** When true, progress animates to 100% then onComplete is called. */
  provisioningReady?: boolean
  /** Called after progress reaches 100% and COMPLETE_HOLD_MS has passed (redirect). */
  onComplete?: () => void
}

/**
 * Full-screen loader shown after registration completion while workspace is being created.
 * Shows a fake progress bar (0% → 95%), then 100% when ready, then redirect via onComplete.
 */
export function WorkspaceLoader({ provisioningReady, onComplete }: WorkspaceLoaderProps = {}) {
  const { formatMessage, locale } = useIntl()
  const isRtl = locale.startsWith('ar')
  const [progress, setProgress] = useState(0)
  const progressRef = useRef(0)
  const completingRef = useRef(false)
  progressRef.current = progress

  // Fake progress 0% → 95% while waiting
  useEffect(() => {
    if (provisioningReady) return
    const start = Date.now()
    const tick = () => {
      const elapsed = Date.now() - start
      const value = FAKE_PROGRESS_CAP * (1 - Math.exp(-elapsed / PROGRESS_DURATION_MS))
      setProgress(Math.min(value, FAKE_PROGRESS_CAP))
    }
    tick()
    const id = setInterval(tick, 80)
    return () => clearInterval(id)
  }, [provisioningReady])

  // When provisioning is ready: animate to 100%, then call onComplete (once)
  useEffect(() => {
    if (!provisioningReady || !onComplete || completingRef.current) return
    completingRef.current = true
    const startProgress = progressRef.current
    const startTime = Date.now()
    let holdId: ReturnType<typeof setTimeout> | undefined
    let cancelled = false

    const animateTo100 = () => {
      if (cancelled) return
      const elapsed = Date.now() - startTime
      const t = Math.min(elapsed / COMPLETE_ANIMATION_MS, 1)
      const eased = 1 - (1 - t) * (1 - t)
      setProgress(startProgress + (100 - startProgress) * eased)
      if (t < 1) {
        requestAnimationFrame(animateTo100)
      } else {
        setProgress(100)
        holdId = setTimeout(() => {
          if (!cancelled) onComplete()
        }, COMPLETE_HOLD_MS)
      }
    }
    const frame = requestAnimationFrame(animateTo100)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      if (holdId != null) clearTimeout(holdId)
    }
  }, [provisioningReady, onComplete])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/60 backdrop-blur-md"
      role="status"
      aria-live="polite"
      aria-label={formatMessage({ id: 'workspace.creating' })}
    >
      <div className="flex flex-col items-center justify-center gap-6 px-8 py-10 max-w-md text-center">
        {/* Field logo/icon */}
        <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center shrink-0">
          <span className="text-2xl font-bold text-[#060606]" aria-hidden>
            F
          </span>
        </div>

        {/* Supporting text – follows current locale */}
        <p className="text-sm text-gray-500" dir={isRtl ? 'rtl' : 'ltr'} lang={locale}>
          {formatMessage({ id: 'workspace.trustedBy' })}
        </p>

        {/* Main loading message – single sentence in current language only */}
        <p className="text-lg font-medium text-gray-900" dir={isRtl ? 'rtl' : 'ltr'} lang={locale}>
          {formatMessage({ id: 'workspace.creating' })}
        </p>

        {/* Progress bar: fake 0% → 95%, then 100% when provisioning ready */}
        <div
          className="w-full max-w-[280px] h-1.5 bg-gray-200 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  )
}
