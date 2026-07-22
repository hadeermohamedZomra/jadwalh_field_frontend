/**
 * Service layer exports
 * 
 * Import services from here:
 * - Client components: import { useUsers, useCreateUser } from '@/app/services'
 * - Server components: import { getUsers, createUser } from '@/app/services/user-service.server'
 */

// Client-side services (React Query hooks)
export * from './user-service'
export * from './request-service'
export * from './appointment-service'
export * from './quote-service'
export * from './invoice-service'
export * from './client-auth-service'
export * from './global-service'
export * from './profile-service'
export * from './tenant-service'

// Types
export * from './types'
