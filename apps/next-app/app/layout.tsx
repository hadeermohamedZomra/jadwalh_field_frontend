import './globals.css'
import type { Viewport } from 'next'
import { ReactNode } from 'react'
import { defaultLocale } from '../i18n'
import { Providers } from './providers'

/** Matches react-app: limits max zoom so iOS is less likely to auto-zoom on input focus (see index.html comment). */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

// Root layout required by Next.js - must include html/body tags
// The lang attribute will be updated by the [locale] layout via a client component
export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang={defaultLocale}>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
