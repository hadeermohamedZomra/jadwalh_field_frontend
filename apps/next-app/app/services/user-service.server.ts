/**
 * User Service - Server-side API calls using Server Actions
 * 
 * Usage in Server Components:
 * ```tsx
 * import { getUsers } from '@/app/services/user-service.server'
 * 
 * export default async function UsersPage() {
 *   const users = await getUsers()
 *   // ...
 * }
 * ```
 */

'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import type { User, CreateUserDto, UpdateUserDto, PaginatedResponse } from './types'

const baseURL = process.env.NEXT_PUBLIC_BASE_URL || ''

/**
 * Get authentication token from cookies
 */
async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('auth_token')?.value || null
}

/**
 * Fetch wrapper with authentication
 */
async function fetchWithAuth(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAuthToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  return fetch(`${baseURL}${endpoint}`, {
    ...options,
    headers,
  })
}

/**
 * Get all users (Server Action)
 */
export async function getUsers(): Promise<User[]> {
  try {
    const response = await fetchWithAuth('/users', {
      cache: 'no-store', // Always fetch fresh data
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response.statusText}`)
    }

    return response.json()
  } catch (error) {
    console.error('Error fetching users:', error)
    throw error
  }
}

/**
 * Get paginated users (Server Action)
 */
export async function getUsersPaginated(
  page: number = 1,
  perPage: number = 10
): Promise<PaginatedResponse<User>> {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    })

    const response = await fetchWithAuth(`/users?${params}`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response.statusText}`)
    }

    return response.json()
  } catch (error) {
    console.error('Error fetching paginated users:', error)
    throw error
  }
}

/**
 * Get user by ID (Server Action)
 */
export async function getUserById(id: number): Promise<User> {
  try {
    const response = await fetchWithAuth(`/users/${id}`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch user: ${response.statusText}`)
    }

    return response.json()
  } catch (error) {
    console.error('Error fetching user:', error)
    throw error
  }
}

/**
 * Create user (Server Action)
 */
export async function createUser(userData: CreateUserDto) {
  try {
    const response = await fetchWithAuth('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    })

    if (!response.ok) {
      const error = await response.json()
      return {
        error: error.message || 'Failed to create user',
        errors: error.errors,
      }
    }

    const data = await response.json()
    
    // Revalidate the users page
    revalidatePath('/users')
    
    return { success: true, data }
  } catch (error) {
    console.error('Error creating user:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to create user',
    }
  }
}

/**
 * Update user (Server Action)
 */
export async function updateUser(id: number, userData: UpdateUserDto) {
  try {
    const response = await fetchWithAuth(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    })

    if (!response.ok) {
      const error = await response.json()
      return {
        error: error.message || 'Failed to update user',
        errors: error.errors,
      }
    }

    const data = await response.json()
    
    // Revalidate user page and users list
    revalidatePath(`/users/${id}`)
    revalidatePath('/users')
    
    return { success: true, data }
  } catch (error) {
    console.error('Error updating user:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to update user',
    }
  }
}

/**
 * Delete user (Server Action)
 */
export async function deleteUser(id: number) {
  try {
    const response = await fetchWithAuth(`/users/${id}`, {
      method: 'DELETE',
    })

    if (!response.ok) {
      const error = await response.json()
      return {
        error: error.message || 'Failed to delete user',
      }
    }

    // Revalidate users list
    revalidatePath('/users')
    
    return { success: true }
  } catch (error) {
    console.error('Error deleting user:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to delete user',
    }
  }
}
