/**
 * Shared TypeScript types for API responses
 */

export interface ApiResponse<T = any> {
  data: T
  message?: string
  success?: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface ValidationError {
  [field: string]: string[]
}

export interface ApiError {
  message: string
  errors?: ValidationError
  status?: number
}

// User types
export interface User {
  id: number
  name: string
  email: string
  created_at?: string
  updated_at?: string
}

export interface CreateUserDto {
  name: string
  email: string
  password?: string
}

export interface UpdateUserDto {
  name?: string
  email?: string
}

// Auth types
export interface LoginDto {
  email: string
  password: string
}

export interface RegisterDto {
  name: string
  email: string
  password: string
}

export interface AuthResponse {
  user: User
  token: string
}
