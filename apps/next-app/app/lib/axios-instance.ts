'use client'

import axios from 'axios'
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { toast } from 'react-toastify'
import { getStore } from '../store/store'
import { clearAuth } from '../store/auth.slice'
import { clearProfile } from '../store/profile.slice'
import {
  getAuthToken,
  removeAuthToken,
  removeAuthTenant,
} from '../utils/cookie-helper'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** When true, the global response error interceptor will not show a toast. */
    skipGlobalErrorToast?: boolean
  }
}

function isCanceledRequest(error: unknown): boolean {
  if (axios.isCancel(error)) return true
  if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') return true
  if (
    typeof error === 'object' &&
    error != null &&
    'name' in error &&
    (error as { name?: string }).name === 'CanceledError'
  ) {
    return true
  }
  if (error instanceof DOMException && error.name === 'AbortError') return true
  const message =
    typeof error === 'object' &&
    error != null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
      ? (error as { message: string }).message.toLowerCase()
      : ''
  return message === 'canceled' || message === 'request aborted'
}

const instance: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '',
})

instance.interceptors.request.use(
  (requestConfig: InternalAxiosRequestConfig) => {
    const token = getAuthToken()
    if (token) {
      requestConfig.headers.set('Authorization', `Bearer ${token}`)
    }
    requestConfig.headers.set(
      'Cache-Control',
      'no-cache, no-store, max-age=0, must-revalidate',
    )
    requestConfig.headers.set('Pragma', 'no-cache')
    requestConfig.headers.set('Expires', '0')
    requestConfig.headers['Access-Control-Allow-Credentials'] = 'true'
    requestConfig.headers['Access-Control-Allow-Origin'] = '*'

    if (typeof window !== 'undefined') {
      const lang =
        localStorage.getItem('clienthubLang') ??
        document.documentElement?.getAttribute?.('lang') ??
        'ar'
      requestConfig.headers['Accept-Language'] = lang
    }

    return requestConfig
  },
)

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.config?.skipGlobalErrorToast === true) {
      return Promise.reject(error)
    }

    if (isCanceledRequest(error)) {
      return Promise.reject(error)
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
        removeAuthTenant()
        {
          const store = getStore()
          const tenant = store.getState().auth.tenant
          store.dispatch(clearAuth())
          store.dispatch(clearProfile())
          if (typeof window !== 'undefined') {
            const loginPath = tenant ? `/${tenant}/clienthub/login` : '/'
            window.location.href = loginPath
          }
        }
        break
      case 404:
        if (error.response?.data?.message) {
          toast.error(error.response.data.message)
        }
        break
      case 500:
        toast.error(
          error.response?.data?.message ?? 'Something went wrong',
        )
        break
      case 422:
        break
      case 409:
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
  },
)

export default instance
