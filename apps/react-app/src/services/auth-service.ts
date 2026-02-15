/**
 * Authentication Service - OTP-based login/register + Google OAuth
 * Mirrors main jadwalh app auth API pattern.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import instance from '../lib/axios-instance'
import { setAuthToken, getAuthToken } from '@jadwalh-field/utils'
import type {
  SignInInputs,
  SignupPayload,
  VerifyOtpInputs,
  GoogleAuthInputs,
  GoogleLoginInputs,
  User,
  Industry,
  BusinessInfoData,
  CompanySizeData,
  GoalsData,
  FocusAreasData,
  ReferralData,
} from './types'

const AUTH_CONNECTION = 'system'

function getAuthApiBase(): string {
  const base = import.meta.env.VITE_API_URL ?? ''
  return base.replace(/\/$/, '')
}

// Response types
export interface AuthResponse {
  user?: User
  token: string
  redirect_to?: number
  data?: { email?: string; has_schedule?: boolean; invitation_code?: string }
}

// Service functions - email signup/login/verify use VITE_API_URL + /:connection/client
export const authService = {
  /** Send or resend OTP for email login - POST {{url}}/system/client/send */
  async signIn(type: 'send' | 'resend', data: SignInInputs): Promise<{ message?: string }> {
    const url = `${getAuthApiBase()}/${AUTH_CONNECTION}/client/send`
    const { data: res } = await instance.post<{ message?: string }>(url, { email: data.email })
    return res
  },

  /** Register with email (creates user, sends OTP) - POST {{url}}/system/client/signup */
  async signUp(data: SignupPayload): Promise<{ message?: string }> {
    const url = `${getAuthApiBase()}/${AUTH_CONNECTION}/client/signup`
    const { data: res } = await instance.post<{ message?: string }>(url, data)
    return res
  },

  /** Verify OTP and get token - POST {{url}}/system/client/verify */
  async verifyOtp(data: VerifyOtpInputs): Promise<AuthResponse> {
    const url = `${getAuthApiBase()}/${AUTH_CONNECTION}/client/verify`
    const { data: res } = await instance.post<AuthResponse>(url, {
      email: data.email,
      code: data.otp,
    })
    if (res.token) setAuthToken(res.token)
    return res
  },

  /** Register via Google OAuth - POST (creates user) */
  async registerWithGoogle(data: GoogleAuthInputs): Promise<AuthResponse> {
    const { data: res } = await instance.post<AuthResponse>('app/signup-with-google', data)
    if (res.token) setAuthToken(res.token)
    return res
  },

  /** Login via Google OAuth */
  async loginWithGoogle(data: GoogleLoginInputs): Promise<AuthResponse> {
    const { data: res } = await instance.post<AuthResponse>('app/login-with-google', data)
    if (res.token) setAuthToken(res.token)
    return res
  },

  /** Update user profile (steps 3–7) - PUT */
  async updateRegistrationStep(
    payload: Partial<
      BusinessInfoData & CompanySizeData & GoalsData & FocusAreasData & ReferralData
    >
  ): Promise<{ data?: User }> {
    const { data } = await instance.put('app/profile', payload)
    return data
  },

  /** Get industries for step 3 dropdown */
  async getIndustries(): Promise<{ data: Industry[] }> {
    const { data } = await instance.get<{ data: Industry[] }>('app/industries')
    return data
  },

  async logout(): Promise<void> {
    await instance.post('auth/logout')
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await instance.get<User>('auth/me')
    return data
  },

  async refreshToken(): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('auth/refresh')
    if (data.token) setAuthToken(data.token)
    return data
  },
}

// React Query hooks

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      queryClient.clear()
      navigate('/login')
    },
  })
}

export function useCurrentUser() {
  const token = getAuthToken()

  return useQuery({
    queryKey: ['auth', 'currentUser'],
    queryFn: authService.getCurrentUser,
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useRefreshToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.refreshToken,
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] })
    },
  })
}

export function useIndustries() {
  return useQuery({
    queryKey: ['auth', 'industries'],
    queryFn: () => authService.getIndustries(),
  })
}
