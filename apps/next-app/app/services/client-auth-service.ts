import instance from '../lib/axios-instance'
import {
  setAuthToken,
  setAuthTenant,
  removeAuthToken,
  removeAuthTenant,
} from '../utils/cookie-helper'

export interface ClientAuthUser {
  email?: string
  first_name?: string
  last_name?: string
  tenants?: { tenant: string }[]
}

export interface ClientAuthResponse {
  token: string
  user?: ClientAuthUser
}

export interface ClientVerifyOtpInputs {
  email: string
  code: string
}

function getAuthApiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? ''
  return base.replace(/\/$/, '')
}

export const clientAuthService = {
  async sendOtp(tenant: string, email: string): Promise<{ message?: string }> {
    const url = `${getAuthApiBase()}/${tenant}/client-hub/auth/send`
    const { data } = await instance.post<{ message?: string }>(
      url,
      { email },
      { skipGlobalErrorToast: true }
    )
    return data
  },

  async resendOtp(tenant: string, email: string): Promise<{ message?: string }> {
    return this.sendOtp(tenant, email)
  },

  async verifyOtp(
    tenant: string,
    payload: ClientVerifyOtpInputs
  ): Promise<ClientAuthResponse> {
    const url = `${getAuthApiBase()}/${tenant}/client-hub/auth/verify`
    const { data } = await instance.post<ClientAuthResponse>(
      url,
      { email: payload.email, code: payload.code },
      { skipGlobalErrorToast: true }
    )
    if (data.token) setAuthToken(data.token, null)
    setAuthTenant(tenant)
    return data
  },

  logout(): void {
    removeAuthToken()
    removeAuthTenant()
  },
}
