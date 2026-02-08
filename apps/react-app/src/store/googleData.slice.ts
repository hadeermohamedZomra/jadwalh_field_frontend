import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export interface GoogleData {
  email?: string
  access_token?: string
  expire_token?: string
  refresh_token?: string
  google_id?: string
  first_name?: string
  last_name?: string
}

const initialState: GoogleData = {}

const googleDataSlice = createSlice({
  name: 'googleData',
  initialState,
  reducers: {
    setGoogleData: (_, action: { payload: GoogleData }) => action.payload,
    resetGoogleData: () => initialState,
  },
})

export const { setGoogleData, resetGoogleData } = googleDataSlice.actions

export const getGoogleData = (state: RootState) => state.googleData

export default googleDataSlice.reducer
