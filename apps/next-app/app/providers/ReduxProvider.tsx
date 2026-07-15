'use client'

import type { ReactNode } from 'react'
import { useRef, useEffect, useMemo } from 'react'
import { Provider, useStore } from 'react-redux'
import { getStore, AppStore } from '../store/store'
import { setAuth } from '../store/auth.slice'
import { getAuthTokenFromStorage, getAuthTenant } from '../utils/cookie-helper'

interface ReduxProviderProps {
  children: ReactNode
}

function AuthHydrate() {
  const reduxStore = useStore()
  useEffect(() => {
    const token = getAuthTokenFromStorage()
    const tenant = getAuthTenant()
    if (token && tenant) {
      reduxStore.dispatch(setAuth({ token, tenant }))
    }
  }, [reduxStore])
  return null
}

export function ReduxProvider({ children }: ReduxProviderProps) {
  const storeRef = useRef<AppStore | undefined>(undefined)
  if (!storeRef.current) {
    storeRef.current = getStore()
  }

  return (
    <Provider store={storeRef.current}>
      <AuthHydrate />
      {children}
    </Provider>
  )
}
