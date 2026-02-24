import { createSlice } from '@reduxjs/toolkit';
import type { RootState } from './store';
const initialState: { lang: string } = {
  lang: typeof window !== 'undefined' ? localStorage.getItem('lang') || 'ar' : 'ar',
};

export const langSlice = createSlice({
  name: 'lang',
  initialState,
  reducers: {
    setLang: (state, { payload: { lang } }) => {
      state.lang = lang;
    },
  },
});

// Action creators are generated for each case reducer function
export const { setLang } = langSlice.actions;

export const getLangState = (state: RootState) => state.lang;

export default langSlice.reducer;
