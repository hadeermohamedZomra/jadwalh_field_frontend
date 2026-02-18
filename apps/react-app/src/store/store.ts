import { configureStore } from '@reduxjs/toolkit'
import googleDataReducer from './googleData.slice'
import registrationReducer, {
  loadRegistrationFromStorage,
  clearRegistrationStorage,
  REGISTRATION_STORAGE_KEY,
} from './registration.slice'
import enumsReducer from './enums.slice'
import authReducer from './auth.slice'

const registrationPreload = (() => {
  const loaded = loadRegistrationFromStorage()
  if (!loaded) return undefined
  return { registration: { ...registrationReducer(undefined, { type: '' }), ...loaded } }
})()

export const store = configureStore({
  reducer: {
    googleData: googleDataReducer,
    registration: registrationReducer,
    enumsData: enumsReducer,
    auth: authReducer,
  },
  preloadedState: registrationPreload,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: { ignoredActions: [] },
    }).concat((store) => (next) => (action) => {
      const result = next(action)
      if (action.type === 'registration/setRegistrationData' || action.type === 'registration/setCurrentStep') {
        try {
          const state = store.getState()
          localStorage.setItem(REGISTRATION_STORAGE_KEY, JSON.stringify(state.registration))
        } catch {
          // ignore
        }
      }
      if (action.type === 'registration/resetRegistration' || action.type === 'auth/clearAuth') {
        clearRegistrationStorage()
      }
      return result
    }),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
