import { createAxiosInstance } from '@jadwalh-field/api'

// Create axios instance for React app
const instance = createAxiosInstance({
  baseURL: import.meta.env.VITE_API_URL || '',
})

export default instance
