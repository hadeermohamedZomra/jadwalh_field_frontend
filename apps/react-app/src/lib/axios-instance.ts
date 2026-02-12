import { createAxiosInstance } from '@jadwalh-field/api'

// Create axios instance for React app
const instance = createAxiosInstance({
  baseURL: import.meta.env.VITE_API_URL || '',
  // Don't redirect to /404 on 404 - let components handle (e.g. toast + stay on page)
  onNotFound: () => {},
})

export default instance
