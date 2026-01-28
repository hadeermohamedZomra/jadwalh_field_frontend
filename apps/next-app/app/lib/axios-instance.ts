'use client'

import axios from 'axios'
import { toast } from 'react-toastify'
import { getStore } from '../store/store'
import { getTenantSlug } from '../store/tenantSlug.slice'
import { getAuthToken, removeAuthToken } from '../utils/cookie-helper'

const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || '',
})

instance.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  config.headers['Access-Control-Allow-Credentials'] = 'true'
  config.headers['Access-Control-Allow-Origin'] = '*'
  
  // Get language from localStorage (client-side only)
  if (typeof window !== 'undefined') {
    const lang = localStorage.getItem('lang')
    if (lang) {
      config.headers['Accept-Language'] = lang
    }
  }

  // Add tenant slug to URL if it exists
  try {
    const store = getStore()
    const state = store.getState()
    const tenantSlug = getTenantSlug(state)

    // List of endpoints that should NOT have tenant slug prepended
    const excludedEndpoints = [
      '/app/time-zones',
      '/app/timezones',
    ]

    if (tenantSlug && config.url) {
      // Check if this endpoint should be excluded
      const isExcluded = excludedEndpoints.some((endpoint) =>
        config.url?.includes(endpoint)
      )

      // Only add tenant slug if URL doesn't already start with it,
      // is not an absolute URL, and is not in the excluded list
      if (
        !config.url.startsWith('http') &&
        !config.url.startsWith(`/${tenantSlug}/`) &&
        !isExcluded
      ) {
        // Remove leading slash if present
        const cleanUrl = config.url.startsWith('/') ? config.url.slice(1) : config.url
        config.url = `/${tenantSlug}/${cleanUrl}`
      }
    }
  } catch (error) {
    // Store might not be available in some contexts, continue without tenant slug
    console.warn('Could not access Redux store for tenant slug:', error)
  }

  return config
})

// Error handling for axios instance and show error message with toast for every possible error
instance.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // Handle navigation - use window.location for redirects in interceptors
    // For programmatic navigation in components, use Next.js router
    const handleNavigation = (path: string) => {
      if (typeof window !== 'undefined') {
        window.location.href = path
      }
    }

    switch (error?.response?.status) {
      case 400:
        if (error.response?.data?.message) {
          toast.error(error.response.data.message)
        }
        break
      case 401:
        if (error.response?.data?.message) {
          toast.error(error.response.data.message)
        }
        removeAuthToken()
        // Redirect to home page - adjust path based on your locale structure
        handleNavigation('/')
        break
      case 404:
        if (error.response?.data?.message) {
          toast.error(error.response.data.message)
        }
        handleNavigation('/404')
        break
      case 500:
        toast.error('Something went wrong')
        handleNavigation('/error')
        break
      case 422:
        // Validation errors (422) - don't show toast here
        // These typically contain field-specific errors that should be displayed
        // in form fields. Handle them in your component's catch block.
        // Example: error.response.data.errors = { email: ['Invalid email'], password: ['Too short'] }
        break
      case 409:
        // Conflict errors (409) - don't show toast here
        // These indicate resource conflicts (e.g., duplicate email)
        // Handle them in your component to show appropriate messages
        break
      default:
        if (error.response?.data?.message) {
          toast.error(error.response.data.message)
        } else if (error.message) {
          toast.error(error.message)
        }
        break
    }
    return Promise.reject(error)
  }
)

export default instance
