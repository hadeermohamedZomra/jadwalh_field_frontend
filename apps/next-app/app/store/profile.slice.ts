import { createSlice } from '@reduxjs/toolkit'
import type {
  ClientHubClient,
  ClientHubProfileResponse,
  ClientHubSettings,
  ClientHubBusiness,
} from '../services/types'
import type { RootState } from './store'

export interface ProfileState {
  client: ClientHubClient | null
  settings: ClientHubSettings | null
  business: ClientHubBusiness | null
}

const initialState: ProfileState = {
  client: null,
  settings: null,
  business: null,
}

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (state, action: { payload: ClientHubProfileResponse }) => {
      state.client = action.payload.client
      state.settings = action.payload.settings
      state.business = action.payload.business
    },
    setClient: (state, action: { payload: ClientHubClient }) => {
      state.client = action.payload
    },
    setSettings: (state, action: { payload: ClientHubSettings }) => {
      state.settings = action.payload
    },
    setBusiness: (state, action: { payload: ClientHubBusiness }) => {
      state.business = action.payload
    },
    clearProfile: () => initialState,
  },
})

export const { setProfile, setClient, setSettings, setBusiness, clearProfile } =
  profileSlice.actions

export const selectClientProfile = (state: RootState) => state.profile.client
export const selectClientHubSettings = (state: RootState) => state.profile.settings
export const selectClientHubProfile = (state: RootState) => state.profile
export const selectCompanySettings = (state: RootState) => state.profile.business

export default profileSlice.reducer
