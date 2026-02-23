import './globals.css'
import { ReactNode } from 'react'
import { defaultLocale } from '../i18n'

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
        {children}
      </body>
    </html>
  )
}
