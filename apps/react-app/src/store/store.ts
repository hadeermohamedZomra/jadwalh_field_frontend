import { configureStore } from '@reduxjs/toolkit'
import googleDataReducer from './googleData.slice'
import registrationReducer from './registration.slice'
import enumsReducer from './enums.slice'
import authReducer from './auth.slice'

export const store = configureStore({
  reducer: {
    googleData: googleDataReducer,
    registration: registrationReducer,
    enumsData: enumsReducer,
    auth: authReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
