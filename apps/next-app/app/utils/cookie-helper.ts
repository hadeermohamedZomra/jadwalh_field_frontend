/**
 * Cookie helper utilities for managing authentication tokens.
 *
 * Cookie + localStorage keys are namespaced (`clienthubAuth*`) so they do not
 * collide with react-app's `authToken` cookie on localhost (cookies are shared
 * across ports on the same host).
 */

import { CLIENT_HUB_EMAIL_KEY } from "./tenant-routes"

const AUTH_TOKEN_KEY = 'clienthubAuthToken'

export function getAuthTokenFromStorage(): string | null {
  if (typeof document === 'undefined') return null
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

/**
 * Get authentication token from cookies
 */
export function getAuthToken(): string | null {
  if (typeof document === 'undefined') return null

  const cookies = document.cookie.split(';')
  const tokenCookie = cookies.find((cookie) =>
    cookie.trim().startsWith(`${AUTH_TOKEN_KEY}=`)
  )

  if (tokenCookie) {
    return tokenCookie.split('=')[1]?.trim() || null
  }

  // Fallback to localStorage if cookie not found
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

/**
 * Set authentication token in cookie
 */
export function setAuthToken(token: string, days: number = 7): void {
  if (typeof document === 'undefined') return

  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)

  document.cookie = `${AUTH_TOKEN_KEY}=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`

  // Also store in localStorage as fallback
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

/**
 * Remove authentication token from cookies and localStorage
 */
export function removeAuthToken(): void {
  if (typeof document === 'undefined') return

  document.cookie = `${AUTH_TOKEN_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(CLIENT_HUB_EMAIL_KEY)
}

const AUTH_TENANT_KEY = 'clienthubAuthTenant'

export function getAuthTenant(): string | null {
  if (typeof document === 'undefined') return null
  return localStorage.getItem(AUTH_TENANT_KEY)
}

export function setAuthTenant(tenant: string): void {
  if (typeof document === 'undefined') return
  localStorage.setItem(AUTH_TENANT_KEY, tenant)
}

export function removeAuthTenant(): void {
  if (typeof document === 'undefined') return
  localStorage.removeItem(AUTH_TENANT_KEY)
}
