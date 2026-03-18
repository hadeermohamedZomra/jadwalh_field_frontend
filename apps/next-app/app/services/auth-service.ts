/**
 * Authentication Service - OTP-based email login (send OTP → verify OTP)
 * Backend base URL is configurable via NEXT_PUBLIC_API_URL (or NEXT_PUBLIC_BASE_URL).
 */

'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import instance from '@/app/lib/axios-instance'
import type {
  LoginDto,
  RegisterDto,
  AuthResponse,
  SignInInputs,
  VerifyOtpInputs,
} from './types'
import {
  setAuthToken,
  setAuthTenant,
  removeAuthToken,
  removeAuthTenant,
} from '@jadwalh-field/utils'

function getAuthApiBase(): string {
  const base =
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_BASE_URL) ||
    ''
  return base.replace(/\/$/, '')
}

// Service functions
export const authService = {
  /** Send or resend OTP for email login - POST {{base}}/system/member/send | resend */
  async signIn(
    type: 'send' | 'resend',
    data: SignInInputs
  ): Promise<{ message?: string }> {
    const path = type === 'resend' ? 'resend' : 'send'
    const url = `${getAuthApiBase()}/system/member/${path}`
    const { data: res } = await instance.post<{ message?: string }>(url, {
      email: data.email,
    })
    return res
  },

  /** Verify OTP and get token - POST {{base}}/system/member/verify */
  async verifyOtp(data: VerifyOtpInputs): Promise<AuthResponse> {
    const url = `${getAuthApiBase()}/system/member/verify`
    const { data: res } = await instance.post<AuthResponse>(url, {
      email: data.email,
      code: data.otp,
    })
    if (res.token) setAuthToken(res.token)
    const tenant = res.user?.tenants?.[0]?.tenant
    if (tenant) setAuthTenant(tenant)
    return res
  },

  /** Clear token and tenant locally (no backend logout call for OTP flow). */
  async logout(): Promise<void> {
    removeAuthToken()
    removeAuthTenant()
  },

  // Legacy (optional – backend may provide later)
  async login(credentials: LoginDto): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/login', credentials)
    return data
  },

  async register(userData: RegisterDto): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/register', userData)
    return data
  },

  async refreshToken(): Promise<AuthResponse> {
    const { data } = await instance.post<AuthResponse>('/auth/refresh')
    return data
  },
}

// React Query hooks for OTP flow

export function useSendOtp(redirectPath: string = '/login/verify-email') {
  const router = useRouter()

  return useMutation({
    mutationFn: (email: string) => authService.signIn('send', { email }),
    onSuccess: (_, email) => {
      if (typeof window !== 'undefined' && email) {
        sessionStorage.setItem('login_email', email)
      }
      router.push(redirectPath)
    },
  })
}

export function useResendOtp() {
  return useMutation({
    mutationFn: (email: string) => authService.signIn('resend', { email }),
  })
}

export function useVerifyOtp(redirectPath: string = '/') {
  const router = useRouter()

  return useMutation({
    mutationFn: (data: VerifyOtpInputs) => authService.verifyOtp(data),
    onSuccess: () => {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('login_email')
      }
      router.push(redirectPath)
    },
  })
}

export function useLogout(redirectPath: string = '/login') {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      router.push(redirectPath)
    },
  })
}

// Legacy hooks (password login – if backend adds it later)
export function useLogin() {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      setAuthToken(data.token)
      router.push('/')
    },
  })
}

export function useRegister() {
  const router = useRouter()

  return useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      setAuthToken(data.token)
      router.push('/')
    },
  })
}
