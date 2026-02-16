import { createAxiosInstance } from '@jadwalh-field/api'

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
})

export default instance
