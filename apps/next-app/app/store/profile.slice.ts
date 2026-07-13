import { createSlice } from '@reduxjs/toolkit'
import type {
  ClientHubClient,
  ClientHubProfileResponse,
  ClientHubSettings,
} from '../services/types'
import type { RootState } from './store'

export interface ProfileState {
  client: ClientHubClient | null
  settings: ClientHubSettings | null
}

const initialState: ProfileState = {
  client: null,
  settings: null,
}

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (state, action: { payload: ClientHubProfileResponse }) => {
      state.client = action.payload.client
      state.settings = action.payload.settings
    },
    setClient: (state, action: { payload: ClientHubClient }) => {
      state.client = action.payload
    },
    setSettings: (state, action: { payload: ClientHubSettings }) => {
      state.settings = action.payload
    },
    clearProfile: () => initialState,
  },
})

export const { setProfile, setClient, setSettings, clearProfile } =
  profileSlice.actions

export const selectClientProfile = (state: RootState) => state.profile.client
export const selectClientHubSettings = (state: RootState) => state.profile.settings
export const selectClientHubProfile = (state: RootState) => state.profile

export default profileSlice.reducer
