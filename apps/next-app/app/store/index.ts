// Export store and types
export { makeStore, getStore } from './store'
export type { AppStore, RootState, AppDispatch } from './store'

// Export hooks
export { useAppDispatch, useAppSelector } from './hooks'

// Auth slice
export {
  setAuth,
  clearAuth,
  selectAuthToken,
  selectAuthTenant,
  selectIsAuthenticated,
} from './auth.slice'

// Enums slice
export { setEnums, getEnumsData } from './enums.slice'
// Profile slice
export {
  setProfile,
  setClient,
  setSettings,
  setBusiness,
  setCurrency,
  clearProfile,
  selectClientProfile,
  selectClientHubSettings,
  selectClientHubProfile,
  selectCompanySettings,
  selectCurrency,
} from './profile.slice'
export type { ProfileState } from './profile.slice'
