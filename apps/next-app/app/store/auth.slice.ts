import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export interface AuthState {
  token: string | null
  tenant: string | null
}

const initialState: AuthState = {
  token: null,
  tenant: null,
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
    clearAuth: () => initialState,
  },
})

export const { setAuth, clearAuth } = authSlice.actions

export const selectAuthToken = (state: RootState) => state.auth.token
export const selectAuthTenant = (state: RootState) => state.auth.tenant
export const selectIsAuthenticated = (state: RootState) =>
  !!state.auth.token && !!state.auth.tenant

export default authSlice.reducer
