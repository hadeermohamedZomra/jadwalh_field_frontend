import { useLocale } from '../hooks/useLocale'

const locales = ['en', 'ar'] as const

export function LocaleSwitcher() {
  const { locale, changeLocale } = useLocale()

  return (
    <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
      {locales.map((loc) => (
        <button
          key={loc}
          onClick={() => changeLocale(loc)}
          style={{
            padding: '0.25rem 0.5rem',
            cursor: 'pointer',
            backgroundColor: locale === loc ? '#2563eb' : '#e5e7eb',
            color: locale === loc ? 'white' : 'black',
            border: 'none',
            borderRadius: '0.25rem',
          }}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
