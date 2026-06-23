import { createSlice } from '@reduxjs/toolkit';
import type { ProfileDataApi } from '@/services/types';
import type { RootState } from './store';

const initialState: ProfileDataApi = {
  full_name: '',
  email: '',
  company_name: '',
  image_url: '',
  currency:'',
  role_key: 0,
  role_value: '',
  status_key: 0,
  is_verified: false,
  status_value: '',
  id: 0,
  permissions: [],
  features_flags: {} as Record<string, boolean>,
  provisioning_status: 0 as number,
  regional_settings: {
    date_format: '',
    timezone: '',
  },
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
export const getPermissions = (state: RootState) => state.profile.permissions;
export const getFeatureFlags = (state: RootState) => state.profile.features_flags;


export default profileSlice.reducer;
