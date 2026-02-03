'use client'

import type { ReactNode } from 'react'
import { useRef } from 'react'
import { Provider } from 'react-redux'
import { getStore, AppStore } from '../store/store'

interface ReduxProviderProps {
  children: ReactNode
}

export function ReduxProvider({ children }: ReduxProviderProps) {
  const storeRef = useRef<AppStore | undefined>(undefined)
  if (!storeRef.current) {
    // Use the singleton store instance
    storeRef.current = getStore()
  }

  return <Provider store={storeRef.current}>{children}</Provider>
}
