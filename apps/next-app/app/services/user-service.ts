/**
 * User Service - Client-side API calls using React Query + Axios
 * 
 * Usage in Client Components:
 * ```tsx
 * 'use client'
 * import { useUsers, useCreateUser } from '@/app/services/user-service'
 * 
 * export default function UsersPage() {
 *   const { data: users, isLoading } = useUsers()
 *   const createUser = useCreateUser()
 *   // ...
 * }
 * ```
 */

'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'
import type { User, CreateUserDto, UpdateUserDto, PaginatedResponse } from './types'

// Service functions
export const userService = {
  /**
   * Get all users
   */
  async getUsers(): Promise<User[]> {
    const { data } = await instance.get<User[]>('/users')
    return data
  },

  /**
   * Get paginated users
   */
  async getUsersPaginated(page: number = 1, perPage: number = 10): Promise<PaginatedResponse<User>> {
    const { data } = await instance.get<PaginatedResponse<User>>('/users', {
      params: { page, per_page: perPage },
    })
    return data
  },

  /**
   * Get user by ID
   */
  async getUserById(id: number): Promise<User> {
    const { data } = await instance.get<User>(`/users/${id}`)
    return data
  },

  /**
   * Create a new user
   */
  async createUser(userData: CreateUserDto): Promise<User> {
    const { data } = await instance.post<User>('/users', userData)
    return data
  },

  /**
   * Update user
   */
  async updateUser(id: number, userData: UpdateUserDto): Promise<User> {
    const { data } = await instance.put<User>(`/users/${id}`, userData)
    return data
  },

  /**
   * Delete user
   */
  async deleteUser(id: number): Promise<void> {
    await instance.delete(`/users/${id}`)
  },
}

// React Query hooks

/**
 * Hook to fetch all users
 */
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: userService.getUsers,
  })
}

/**
 * Hook to fetch paginated users
 */
export function useUsersPaginated(page: number = 1, perPage: number = 10) {
  return useQuery({
    queryKey: ['users', 'paginated', page, perPage],
    queryFn: () => userService.getUsersPaginated(page, perPage),
  })
}

/**
 * Hook to fetch a single user by ID
 */
export function useUser(id: number) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => userService.getUserById(id),
    enabled: !!id, // Only fetch if ID exists
  })
}

/**
 * Hook to create a user
 */
export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: userService.createUser,
    onSuccess: () => {
      // Invalidate and refetch users list
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

/**
 * Hook to update a user
 */
export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserDto }) =>
      userService.updateUser(id, data),
    onSuccess: (_, variables) => {
      // Invalidate specific user and users list
      queryClient.invalidateQueries({ queryKey: ['users', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

/**
 * Hook to delete a user
 */
export function useDeleteUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: userService.deleteUser,
    onSuccess: () => {
      // Invalidate users list
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}
