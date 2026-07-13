import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export interface EnumsState {
  enums: Record<string, Array<{ label: string; value: string }>>
}

const initialState: EnumsState = {
  enums: {},
}

const enumsSlice = createSlice({
  name: 'enumsData',
  initialState,
  reducers: {
    setEnums: (state, action) => {
      state.enums = action.payload
    },
  },
})

export const { setEnums } = enumsSlice.actions
export const getEnumsData = (state: RootState) => state.enumsData
export default enumsSlice.reducer
