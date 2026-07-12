import { configureStore, createSlice } from '@reduxjs/toolkit'

const appSlice = createSlice({
  name: 'app',
  initialState: {},
  reducers: {},
})

export const makeStore = () => {
  return configureStore({
    reducer: {
      app: appSlice.reducer,
    },
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']

// Singleton store instance for use outside React components (e.g., axios interceptors)
let storeInstance: AppStore | undefined

export const getStore = (): AppStore => {
  if (typeof window === 'undefined') {
    // Server-side: create new store
    return makeStore()
  }
  // Client-side: return singleton instance
  if (!storeInstance) {
    storeInstance = makeStore()
  }
  return storeInstance
}
