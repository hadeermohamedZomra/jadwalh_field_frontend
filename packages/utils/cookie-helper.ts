/**
 * Cookie helper utilities for managing authentication tokens
 */

const AUTH_TOKEN_KEY = 'authToken'

/**
 * Get authentication token from localStorage only.
 * Use this when you need to treat "cleared localStorage" as logged out
 * (e.g. route guards), so cookie alone does not keep the user "in".
 */
export function getAuthTokenFromStorage(): string | null {
  if (typeof document === 'undefined') return null
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

/**
 * Get authentication token from cookies, then localStorage fallback.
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

  return localStorage.getItem(AUTH_TOKEN_KEY)
}

/**
 * Set authentication token in cookie and localStorage.
 * @param days Cookie lifetime in days. Pass `null` for no expiry (indefinite session).
 */
export function setAuthToken(token: string, days: number | null = 7): void {
  if (typeof document === 'undefined') return

  const cookieValue =
    days === null
      ? `${AUTH_TOKEN_KEY}=${token}; path=/; SameSite=Lax`
      : (() => {
          const expires = new Date()
          expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
          return `${AUTH_TOKEN_KEY}=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`
        })()

  document.cookie = cookieValue
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

/**
 * Remove authentication token from cookies and localStorage
 */
export function removeAuthToken(): void {
  if (typeof document === 'undefined') return

  document.cookie = `${AUTH_TOKEN_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

/** Tenant key used as AUTH_CONNECTION in auth API URLs (from verify OTP response) */
const AUTH_TENANT_KEY = 'authTenant'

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
