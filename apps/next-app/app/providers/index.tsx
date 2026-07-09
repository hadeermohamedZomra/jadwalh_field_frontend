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
 * Note: I18nProvider is handled separately in layout.tsx via LangContext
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
