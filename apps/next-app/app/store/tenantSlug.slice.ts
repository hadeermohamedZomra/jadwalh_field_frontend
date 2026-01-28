import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface TenantSlugState {
  tenantSlug: string | null
}

const initialState: TenantSlugState = {
  tenantSlug: null,
}

const tenantSlugSlice = createSlice({
  name: 'tenantSlug',
  initialState,
  reducers: {
    setTenantSlug: (state, action: PayloadAction<string | null>) => {
      state.tenantSlug = action.payload
    },
    clearTenantSlug: (state) => {
      state.tenantSlug = null
    },
  },
})

export const { setTenantSlug, clearTenantSlug } = tenantSlugSlice.actions

// Selector function for getting tenant slug from state
export const getTenantSlug = (state: { tenantSlug: TenantSlugState }) =>
  state.tenantSlug.tenantSlug

export default tenantSlugSlice.reducer
