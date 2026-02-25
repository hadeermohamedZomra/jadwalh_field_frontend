import { createSlice } from '@reduxjs/toolkit';
import type { ProfileDataApi } from '@/services/types';
import type { RootState } from './store';

const initialState: ProfileDataApi = {
  full_name: '',
  email: '',
  company_name: '',
  image_url: '',
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (_, action: { payload: ProfileDataApi }) => {
      return action.payload;
    },
    reset: () => initialState,
  },
});

export const { setProfile, reset } = profileSlice.actions;

export const getProfileData = (state: RootState) => state.profile;

export default profileSlice.reducer;
