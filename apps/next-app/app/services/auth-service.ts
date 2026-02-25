/**
 * Authentication Service - Client-side API calls
 * 
 * Usage:
 * ```tsx
 * 'use client'
 * import { useLogin, useRegister } from '@/app/services/auth-service'
 * 
 * export default function LoginPage() {
 *   const login = useLogin()
 *   // ...
 * }
 * ```
 */

'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import instance from '@/app/lib/axios-instance'
import type { LoginDto, RegisterDto, AuthResponse } from './types'
import { setAuthToken } from '@jadwalh-field/utils'

// Service functions
export const authService = {
  /**
   * Login user
   */
  async login(credentials: LoginDto): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/login', credentials)
    return data
  },

  /**
   * Register new user
   */
  async register(userData: RegisterDto): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/register', userData)
    return data
  },

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    await instance.post('/auth/logout')
  },

  /**
   * Get current user
   */
  // async getCurrentUser() {
  //   const { data } = await instance.get('/auth/me')
  //   return data
  // },

  /**
   * Refresh token
   */
  async refreshToken(): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/refresh')
    return data
  },
}

// React Query hooks

/**
 * Hook to login user
 */
export function useLogin() {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      // Store token
      setAuthToken(data.token)
      // Redirect to home or dashboard
      router.push('/')
    },
  })
}

/**
 * Hook to register user
 */
export function useRegister() {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      // Store token
      setAuthToken(data.token)
      // Redirect to home or dashboard
      router.push('/')
    },
  })
}

/**
 * Hook to logout user
 */
export function useLogout() {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      // Remove token (handled by axios interceptor on 401)
      router.push('/login')
    },
  })
}
