/**
 * Authentication Service - OTP-based login/register + Google OAuth
 * Mirrors main jadwalh app auth API pattern.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import instance from '../lib/axios-instance'
import { clearAuth } from '../store/auth.slice'
import { resetRegistration } from '../store/registration.slice'
import { setAuthToken, getAuthToken, setAuthTenant, getAuthTenant, removeAuthToken, removeAuthTenant } from '@jadwalh-field/utils'
import type {
  SignInInputs,
  SignupPayload,
  AcceptInvitationPayload,
  VerifyOtpInputs,
  GoogleAuthInputs,
  GoogleLoginInputs,
  User,
  Industry,
  Country,
  BusinessInfoData,
  CompanySizeData,
  GoalsData,
  FocusAreasData,
  ReferralData,
  BusinessProfilePayload,
} from './types'

/** Connection segment in auth URLs: tenant after verify, otherwise 'system' */
function getAuthConnection(): string {
  return getAuthTenant() ?? 'system'
}

function getAuthApiBase(): string {
  const base = import.meta.env.VITE_API_URL ?? ''
  return base.replace(/\/$/, '')
}

// Response types (verify OTP returns user.tenants[].tenant and optionally provisioning_status per tenant)
export interface AuthResponse {
  user?: User & {
    tenants?: { tenant: string; provisioning_status?: number }[]
  }
  token: string
  redirect_to?: number
  data?: { email?: string; has_schedule?: boolean; invitation_code?: string }
}

// Service functions - email signup/login/verify use VITE_API_URL + /:connection/client
export const authService = {
  /** Send or resend OTP for email login - POST {{url}}/:connection/client/send or .../resend */
  async signIn(type: 'send' | 'resend', data: SignInInputs): Promise<{ message?: string }> {
    const path = type === 'resend' ? 'resend' : 'send'
    const url = `${getAuthApiBase()}/system/member/${path}`
    const { data: res } = await instance.post<{ message?: string }>(url, { email: data.email })
    return res
  },

  /** Register with email (creates user, sends OTP) - POST {{url}}/:connection/client/signup */
  async signUp(data: SignupPayload): Promise<{ message?: string }> {
    const url = `${getAuthApiBase()}/system/member/signup`
    const { data: res } = await instance.post<{ message?: string }>(url, data)
    return res
  },

  /** Verify OTP and get token - POST {{url}}/:connection/client/verify */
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

  /** Register via Google OAuth - POST {{url}}/:connection/client/signup-by-google */
  async registerWithGoogle(data: GoogleAuthInputs): Promise<AuthResponse> {
    const url = `${getAuthApiBase()}/system/member/signup-by-google`
    const { data: res } = await instance.post<AuthResponse>(url, data)
    if (res.token) setAuthToken(res.token)
    const tenant = res.user?.tenants?.[0]?.tenant
    if (tenant) setAuthTenant(tenant)
    return res
  },

  /** Login via Google OAuth - POST {{url}}/:connection/client/login-by-google */
  async loginWithGoogle(data: GoogleLoginInputs): Promise<AuthResponse> {
    const url = `${getAuthApiBase()}/system/member/login-by-google`
    const { data: res } = await instance.post<AuthResponse>(url, data)
    if (res.token) setAuthToken(res.token)
    const tenant = res.user?.tenants?.[0]?.tenant
    if (tenant) setAuthTenant(tenant)
    return res
  },

  /** Accept invitation - POST {{url}}/:tenant/client/users/accept-invitation */
  async acceptInvitation(tenant: string, data: AcceptInvitationPayload): Promise<AuthResponse> {
    const url = `${getAuthApiBase()}/${tenant}/member/users/accept-invitation`
    const { data: res } = await instance.post<AuthResponse>(url, data)
    if (res.token) setAuthToken(res.token)
    if (tenant) setAuthTenant(tenant)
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

  /** Get industries for step 3 dropdown - GET {{url}}/system/member/industries. Returns array as-is (e.g. Arabic names). */
  async getIndustries(): Promise<Industry[]> {
    const url = `${getAuthApiBase()}/system/member/industries`
    const { data } = await instance.get<Industry[] | { data: Industry[] }>(url)
    return Array.isArray(data) ? data : data?.data ?? []
  },

  /** Get countries for phone code dropdown - GET {{url}}/system/member/countries. Same pattern as industries. */
  async getCountries(): Promise<Country[]> {
    const url = `${getAuthApiBase()}/system/member/countries`
    const { data } = await instance.get<Country[] | { data: Country[] }>(url)
    return Array.isArray(data) ? data : data?.data ?? []
  },

  /**
   * Submit full business profile (all steps after verify OTP) - POST {{url}}/:tenant/client/business-profile
   * Tenant comes from verify OTP response (user.tenants[0].tenant), stored via setAuthTenant. If missing, we throw; the API may also return "tenant is not found" when the tenant is invalid.
   */
  async submitBusinessProfile(payload: BusinessProfilePayload): Promise<{ data?: unknown }> {
    const tenant = getAuthTenant()
    if (!tenant) {
      throw new Error('No tenant found. Complete verify OTP first.')
    }
    const url = `${getAuthApiBase()}/${tenant}/member/business-profile`
    const { data } = await instance.post<{ data?: unknown }>(url, payload)
    return data
  },

  /**
   * Check if workspace/tenant setup is complete (polled after submitBusinessProfile).
   * GET {{url}}/:tenant/client/workspace-status
   */
  async checkWorkspaceStatus(): Promise<{ is_ready: boolean }> {
    const tenant = getAuthTenant()
    if (!tenant) {
      throw new Error('No tenant found. Complete verify OTP first.')
    }
    const url = `${getAuthApiBase()}/${tenant}/member/workspace-status`
    const { data } = await instance.get<{ is_ready: boolean }>(url)
    return data
  },

  /**
   * Check provisioning status (workspace created or not). Poll after submitBusinessProfile.
   * GET {{url}}/:tenant/client/provisioning-status
   * provisioning_status === 3 means ready; redirect to dashboard.
   */
  async checkProvisioningStatus(): Promise<{
    provisioning_status: number
    provisioning_failed_reason: string | null
  }> {
    const tenant = getAuthTenant()
    if (!tenant) {
      throw new Error('No tenant found. Complete verify OTP first.')
    }
    const url = `${getAuthApiBase()}/${tenant}/member/provisioning-status`
    const { data } = await instance.get<{
      provisioning_status: number
      provisioning_failed_reason: string | null
    }>(url)
    return data
  },

  /** Clear token and tenant locally (no logout endpoint). */
  async logout(): Promise<void> {
    removeAuthToken()
    removeAuthTenant()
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
  const dispatch = useDispatch()

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      dispatch(clearAuth())
      dispatch(resetRegistration())
      queryClient.clear()
      navigate('/login')
    },
  })
}

// export function useCurrentUser() {
//   const token = getAuthToken()

//   return useQuery({
//     queryKey: ['auth', 'currentUser'],
//     queryFn: authService.getCurrentUser,
//     enabled: !!token,
//     retry: false,
//     staleTime: 5 * 60 * 1000,
//   })
// }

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

export function useCountries() {
  return useQuery({
    queryKey: ['auth', 'countries'],
    queryFn: () => authService.getCountries(),
  })
}
