'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Lang = 'en' | 'ar'

interface LangContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  isRTL: boolean
}

const LangContext = createContext<LangContextValue | null>(null)

function getInitialLang(): Lang {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('clienthubLang') as Lang | null
    if (stored === 'en' || stored === 'ar') return stored
  }
  return 'ar'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setLangState(getInitialLang())
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    localStorage.setItem('clienthubLang', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang, mounted])

  const setLang = (newLang: Lang) => {
    localStorage.setItem('clienthubLang', newLang)
    document.documentElement.lang = newLang
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr'
    window.location.reload()
  }

  return (
    <LangContext.Provider value={{ lang, setLang, isRTL: lang === 'ar' }}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used within a LangProvider')
  return ctx
}
