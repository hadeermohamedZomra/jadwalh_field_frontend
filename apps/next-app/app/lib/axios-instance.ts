'use client'

import { createAxiosInstance } from '@jadwalh-field/api'
import { getStore } from '../store/store'
import { clearAuth } from '../store/auth.slice'
import { clearProfile } from '../store/profile.slice'

const instance = createAxiosInstance({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '',
  onUnauthorized: () => {
    const store = getStore()
    const tenant = store.getState().auth.tenant
    store.dispatch(clearAuth())
    store.dispatch(clearProfile())
    if (typeof window !== 'undefined') {
      const loginPath = tenant ? `/${tenant}/clienthub/login` : '/'
      window.location.href = loginPath
    }
  },
})

export default instance
