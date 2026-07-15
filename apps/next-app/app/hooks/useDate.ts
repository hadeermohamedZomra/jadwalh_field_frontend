'use client'

import { useEffect, useState } from 'react'
import { useDate as useDateBase } from '@jadwalh-field/hooks'

function getLang(): 'en' | 'ar' {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('clienthubLang')
    if (stored === 'en' || stored === 'ar') return stored
  }
  return 'en'
}

export function useDate() {
  const [locale, setLocale] = useState<'en' | 'ar'>(getLang)

  useEffect(() => {
    const handleStorage = () => setLocale(getLang())
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  return useDateBase({ locale })
}