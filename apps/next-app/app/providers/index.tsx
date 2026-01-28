'use client'

import type { ReactNode } from 'react'
import { QueryProvider } from './QueryProvider'
import { SyncfusionProvider } from './SyncfusionProvider'
import { ToastProvider } from './ToastProvider'
import { ReduxProvider } from './ReduxProvider'

interface ProvidersProps {
  children: ReactNode
}

/**
 * Root providers component for Next.js app
 * Note: IntlProvider is handled by next-intl middleware and layout
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <ReduxProvider>
      <QueryProvider>
        <SyncfusionProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </SyncfusionProvider>
      </QueryProvider>
    </ReduxProvider>
  )
}
