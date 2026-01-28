import { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { defaultLocale } from '../i18n'

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  // Redirect root to default locale
  return redirect(`/${defaultLocale}`)
}
