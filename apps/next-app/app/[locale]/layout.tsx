import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Inter } from 'next/font/google'
import { locales } from '../../i18n'
import { Providers } from '../providers'
import Navigation from '../components/Navigation'
import { SetHtmlAttributes } from '../components/SetHtmlAttributes'
import '../globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Next.js App',
  description: 'Next.js application with internationalization',
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  // Validate locale
  if (!locales.includes(locale as (typeof locales)[number])) {
    notFound()
  }

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages()

  return (
    <>
      <SetHtmlAttributes lang={locale} className={`${inter.variable} antialiased`} />
      <NextIntlClientProvider messages={messages}>
        <Providers>
          <Navigation />
          {children}
        </Providers>
      </NextIntlClientProvider>
    </>
  )
}
