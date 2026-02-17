import { createSlice } from '@reduxjs/toolkit';
import type { RootState } from './store'

const enumsSlice = createSlice({
  name: 'enumsData',
  initialState: {
    enums: {} as any,
  },
  reducers: {
    setEnums: (state, action) => {
      state.enums = action.payload;
    },
  },
});

export const { setEnums } = enumsSlice.actions;
export const getEnumsData = (state: RootState) => state.enumsData;

export default enumsSlice.reducer;
