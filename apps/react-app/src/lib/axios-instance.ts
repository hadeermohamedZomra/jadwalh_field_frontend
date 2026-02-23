import { createAxiosInstance } from '@jadwalh-field/api'
import { store } from '@/store/store'
import { clearAuth } from '@/store/auth.slice'

/** Base API URL (no trailing slash). Use for building full request URLs to avoid duplicate path segments. */
export function getApiBase(): string {
  const base = import.meta.env.VITE_API_URL ?? ''
  return base.replace(/\/$/, '')
}

// Create axios instance for React app
const instance = createAxiosInstance({
  baseURL: getApiBase(),
  // Don't redirect to /404 on 404 - let components handle (e.g. toast + stay on page)
  onNotFound: () => {},
  // Clear Redux auth on 401 so ProtectedRoute redirects to /login (no full page reload)
  onUnauthorized: () => {
    store.dispatch(clearAuth())
  },
})

export default instance
