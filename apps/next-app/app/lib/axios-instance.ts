'use client'

import { createAxiosInstance } from '@jadwalh-field/api'

// Create axios instance for Next.js app
const instance = createAxiosInstance({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || '',
})

export default instance
