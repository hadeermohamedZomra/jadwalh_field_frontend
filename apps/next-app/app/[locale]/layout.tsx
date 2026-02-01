// Simplified layout for testing
export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ar' }]
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  
  return (
    <div>
      <h2>Locale Layout - Testing (Locale: {locale})</h2>
      {children}
    </div>
  )
}
