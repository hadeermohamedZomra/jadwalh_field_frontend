import type { ReactNode } from 'react'
import { AppIntlProvider } from './IntlProvider'
import { EnumsLoader } from './EnumsLoader'
import { QueryProvider } from './QueryProvider'
import { ErrorBoundary } from './ErrorBoundary'
import { SyncfusionProvider } from './SyncfusionProvider'
import { ThemeProvider } from './ThemeProvider'
import { ReduxProvider } from './ReduxProvider'
import { ToastProvider } from './ToastProvider'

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
        <ThemeProvider>
          <AppIntlProvider locale={locale}>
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
      </ReduxProvider>
    </ErrorBoundary>
  )
}
