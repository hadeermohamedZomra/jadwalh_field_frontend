'use client'

import { useLang } from '../contexts/LangContext'

export function LocaleSwitcher() {
  const { lang, setLang } = useLang()

  return (
    <div className="flex gap-2">
      {(['en', 'ar'] as const).map((loc) => (
        <button
          key={loc}
          onClick={() => setLang(loc)}
          className={`px-3 py-1 rounded ${
            lang === loc
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  )
}