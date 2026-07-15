import { configureStore, createSlice } from '@reduxjs/toolkit'
import authReducer from './auth.slice'
import enumsReducer from './enums.slice'
import profileReducer from './profile.slice'
import { getAuthTokenFromStorage, getAuthTenant } from '../utils/cookie-helper'

const appSlice = createSlice({
  name: 'app',
  initialState: {},
  reducers: {},
})

export const makeStore = () => {
  const token = typeof window !== 'undefined' ? getAuthTokenFromStorage() : null
  const tenant = typeof window !== 'undefined' ? getAuthTenant() : null

  return configureStore({
    reducer: {
      app: appSlice.reducer,
      auth: authReducer,
      enumsData: enumsReducer,
      profile: profileReducer,
    },
    preloadedState: {
      auth: {
        token,
        tenant,
      },
    },
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']

// Singleton store instance for use outside React components (e.g., axios interceptors)
let storeInstance: AppStore | undefined

export const getStore = (): AppStore => {
  if (typeof window === 'undefined') {
    // Server-side: create new store
    return makeStore()
  }
  // Client-side: return singleton instance
  if (!storeInstance) {
    storeInstance = makeStore()
  }
  return storeInstance
}
