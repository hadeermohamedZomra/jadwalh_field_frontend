import type { ReactNode } from 'react'
import { useSelector } from 'react-redux'
import { AppIntlProvider } from './IntlProvider'
import { EnumsLoader } from './EnumsLoader'
import { QueryProvider } from './QueryProvider'
import { ErrorBoundary } from './ErrorBoundary'
import { SyncfusionProvider } from './SyncfusionProvider'
import { ThemeProvider } from './ThemeProvider'
import { ReduxProvider } from './ReduxProvider'
import { ToastProvider } from './ToastProvider'
import { getLangState } from '@/store/lang.slice'

interface ProvidersProps {
  children: ReactNode
  locale?: string
}

/**
 * Root providers component that wraps the app with all necessary providers
 * Order matters: ErrorBoundary > ReduxProvider > ThemeProvider > IntlProvider > QueryProvider > SyncfusionProvider > ToastProvider
 */
export function Providers({ children, locale }: ProvidersProps) {
  return (
    <ErrorBoundary>
      <ReduxProvider>
        <IntlProviderBridge locale={locale}>
          {children}
        </IntlProviderBridge>
      </ReduxProvider>
    </ErrorBoundary>
  )
}

function IntlProviderBridge({ children, locale }: ProvidersProps) {
  const { lang } = useSelector(getLangState)
  return (
    <ThemeProvider>
      <AppIntlProvider locale={lang || locale}>
        <QueryProvider>
          <EnumsLoader>
            <SyncfusionProvider>
              <ToastProvider>
                {children}
              </ToastProvider>
            </SyncfusionProvider>
          </EnumsLoader>
        </QueryProvider>
      </AppIntlProvider>
    </ThemeProvider>
  )
}
