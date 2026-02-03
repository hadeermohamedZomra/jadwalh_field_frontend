import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

export default async function NotFound() {
  const t = await getTranslations()

  return (
    <div style={{ padding: '20px' }}>
      <h1>404 - {t('page.notFound')}</h1>
      <p>Could not find requested resource</p>
      <Link href="/" style={{ color: 'blue', textDecoration: 'underline' }}>
        Go back to {t('nav.home')}
      </Link>
    </div>
  )
}
