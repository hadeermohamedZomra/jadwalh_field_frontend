import { type ReactNode, useEffect } from 'react'
import { Provider, useStore } from 'react-redux'
import { store } from '../store/store'
import { setAuth } from '../store/auth.slice'
import { getAuthToken, getAuthTenant } from '@jadwalh-field/utils'

interface ReduxProviderProps {
  children: ReactNode
}

function AuthHydrate() {
  const reduxStore = useStore()
  useEffect(() => {
    const token = getAuthToken()
    const tenant = getAuthTenant()
    if (token || tenant) {
      reduxStore.dispatch(setAuth({ token, tenant: tenant ?? null }))
    }
  }, [reduxStore])
  return null
}

export function ReduxProvider({ children }: ReduxProviderProps) {
  return (
    <Provider store={store}>
      <AuthHydrate />
      {children}
    </Provider>
  )
}
