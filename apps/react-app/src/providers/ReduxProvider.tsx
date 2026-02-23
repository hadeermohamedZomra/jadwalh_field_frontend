import { type ReactNode, useEffect } from 'react'
import { Provider, useStore } from 'react-redux'
import { store } from '../store/store'
import { setAuth } from '../store/auth.slice'
import { setRegistrationData, loadRegistrationFromStorage } from '../store/registration.slice'
import { getAuthTokenFromStorage, getAuthTenant } from '@jadwalh-field/utils'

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

function RegistrationHydrate() {
  const reduxStore = useStore()
  useEffect(() => {
    const loaded = loadRegistrationFromStorage()
    if (loaded) {
      reduxStore.dispatch(setRegistrationData(loaded))
    }
  }, [reduxStore])
  return null
}

export function ReduxProvider({ children }: ReduxProviderProps) {
  return (
    <Provider store={store}>
      <AuthHydrate />
      <RegistrationHydrate />
      {children}
    </Provider>
  )
}
