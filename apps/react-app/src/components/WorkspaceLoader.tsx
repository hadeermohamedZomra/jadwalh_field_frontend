import { useIntl } from 'react-intl'

/**
 * Full-screen loader shown after registration completion while workspace is being created.
 * Matches design: blurred backdrop, Field branding, bilingual message, animated progress bar.
 */
export function WorkspaceLoader() {
  const { formatMessage, locale } = useIntl()
  const isRtl = locale.startsWith('ar')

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

        {/* Animated progress bar */}
        <div className="w-full max-w-[280px] h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full w-1/3 rounded-full bg-emerald-500 workspace-loader-bar"
            style={{
              animation: 'workspace-loader-bar 1.5s ease-in-out infinite',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes workspace-loader-bar {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  )
}
