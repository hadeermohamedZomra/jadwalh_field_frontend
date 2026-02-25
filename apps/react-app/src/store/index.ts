// Export store and types
export { store } from './store'
export type { RootState, AppDispatch } from './store'

// Auth slice (token + tenant profile)
export { setAuth, clearAuth, selectAuthToken, selectAuthTenant, selectIsAuthenticated } from './auth.slice'
export type { AuthState } from './auth.slice'

// Lang slice
export { setLang, getLangState } from './lang.slice'

// Profile slice
export { setProfile, getProfileData } from './profile.slice'

// Export hooks
export { useAppDispatch, useAppSelector } from './hooks'