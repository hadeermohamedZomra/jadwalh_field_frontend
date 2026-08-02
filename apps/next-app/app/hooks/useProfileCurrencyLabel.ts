'use client'

import { useSelector } from 'react-redux'
import { useLang } from '@/app/contexts/LangContext'
import { selectCurrency } from '@/app/store/profile.slice'

/** Display label from client-hub profile currency (ar → symbol, en → code). */
export function useProfileCurrencyLabel(): string {
  const { lang } = useLang()
  const currency = useSelector(selectCurrency)
  if (!currency) return ''
  return lang === 'ar' ? currency.symbol : currency.code
}
