import type { Metadata, Viewport } from 'next'
import { ReactNode } from 'react'
import { Providers } from './providers'
import { I18nProvider } from './providers/I18nProvider'
import { LangProvider } from './contexts/LangContext'
import './globals.css'

export const metadata: Metadata = {
  title: 'Client Hub',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="ar">
      <body suppressHydrationWarning>
        <Providers>
          <LangProvider>
            <I18nProvider>
              {children}
            </I18nProvider>
          </LangProvider>
        </Providers>
      </body>
    </html>
  )
}