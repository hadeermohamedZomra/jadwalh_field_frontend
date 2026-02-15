import { configureStore } from '@reduxjs/toolkit'
import googleDataReducer from './googleData.slice'
import registrationReducer from './registration.slice'
import enumsReducer from './enums.slice'

export const store = configureStore({
  reducer: {
    googleData: googleDataReducer,
    registration: registrationReducer,
    enumsData: enumsReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
