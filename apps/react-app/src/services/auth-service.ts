/**
 * Authentication Service - API calls using React Query
 * 
 * Usage:
 * ```tsx
 * import { useLogin, useRegister } from '@/services/auth-service'
 * 
 * function LoginPage() {
 *   const login = useLogin()
 *   // ...
 * }
 * ```
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import instance from '../lib/axios-instance'
import type { LoginDto, RegisterDto, AuthResponse, User } from './types'
import { setAuthToken, getAuthToken } from '@jadwalh-field/utils'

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
  async getCurrentUser(): Promise<User> {
    const { data } = await instance.get<User>('/auth/me')
    return data
  },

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
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      // Store token
      setAuthToken(data.token)
      // Invalidate and refetch current user
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] })
      // Redirect to home or dashboard
      navigate('/')
    },
  })
}

/**
 * Hook to register user
 */
export function useRegister() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      // Store token
      setAuthToken(data.token)
      // Invalidate and refetch current user
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] })
      // Redirect to home or dashboard
      navigate('/')
    },
  })
}

/**
 * Hook to logout user
 */
export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      // Clear all queries
      queryClient.clear()
      // Remove token (handled by axios interceptor on 401)
      navigate('/login')
    },
  })
}

/**
 * Hook to get current authenticated user
 * Automatically refetches when token changes
 */
export function useCurrentUser() {
  const token = getAuthToken()

  return useQuery({
    queryKey: ['auth', 'currentUser'],
    queryFn: authService.getCurrentUser,
    enabled: !!token, // Only fetch if token exists
    retry: false, // Don't retry on 401 errors
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
  })
}

/**
 * Hook to refresh authentication token
 */
export function useRefreshToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.refreshToken,
    onSuccess: (data) => {
      // Update token
      setAuthToken(data.token)
      // Refetch current user with new token
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] })
    },
  })
}
