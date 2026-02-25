import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'
import type { User } from '../services/types'

export interface AuthState {
  token: string | null
  tenant: string | null
  /** User profile from profile/me endpoint, set after signup and on app load */
  user: User | null
}

const initialState: AuthState = {
  token: null,
  tenant: null,
  user: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuth: (
      state,
      action: { payload: { token: string | null; tenant?: string | null } }
    ) => {
      state.token = action.payload.token
      if (action.payload.tenant !== undefined) {
        state.tenant = action.payload.tenant
      }
    },
    setUser: (state, action: { payload: User | null }) => {
      state.user = action.payload
    },
    clearAuth: () => initialState,
  },
})

export const { setAuth, setUser, clearAuth } = authSlice.actions

export const selectAuthToken = (state: RootState) => state.auth.token
export const selectAuthTenant = (state: RootState) => state.auth.tenant
export const selectAuthUser = (state: RootState) => state.auth.user
export const selectIsAuthenticated = (state: RootState) =>
  !!state.auth.token && !!state.auth.tenant

export default authSlice.reducer
