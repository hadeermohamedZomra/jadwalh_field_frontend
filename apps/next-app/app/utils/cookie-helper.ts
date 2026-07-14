/**
 * Cookie helper utilities for managing authentication tokens
 */

import { CLIENT_HUB_EMAIL_KEY } from "./tenant-routes"

/**
 * Get authentication token from cookies
 */
export function getAuthToken(): string | null {
  if (typeof document === 'undefined') return null
  
  const cookies = document.cookie.split(';')
  const tokenCookie = cookies.find((cookie) =>
    cookie.trim().startsWith('authToken=')
  )
  
  if (tokenCookie) {
    return tokenCookie.split('=')[1]?.trim() || null
  }
  
  // Fallback to localStorage if cookie not found
  return localStorage.getItem('authToken')
}

/**
 * Set authentication token in cookie
 */
export function setAuthToken(token: string, days: number = 7): void {
  if (typeof document === 'undefined') return
  
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  
  document.cookie = `authToken=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`
  
  // Also store in localStorage as fallback
  localStorage.setItem('authToken', token)
}

/**
 * Remove authentication token from cookies and localStorage
 */
export function removeAuthToken(): void {
  if (typeof document === 'undefined') return
  
  document.cookie = 'authToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
  localStorage.removeItem('authToken')
  localStorage.removeItem(CLIENT_HUB_EMAIL_KEY)
}
