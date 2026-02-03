# Backend Service Calls Guide

This guide explains how to handle backend service calls in the Next.js application.

## Architecture Overview

The app supports multiple patterns for calling backend services:

1. **Client Components** - Use React Query + Axios (recommended for data fetching)
2. **Client Components** - Use Axios directly (for mutations/forms)
3. **Server Components** - Use Server Actions or native fetch (for SSR)

## Setup

### 1. Axios Instance

The axios instance is pre-configured with:
- Base URL from `NEXT_PUBLIC_BASE_URL`
- Automatic token injection (Bearer token)
- Error handling interceptors
- Language header support

**Location:** `app/lib/axios-instance.ts`

### 2. React Query

React Query is configured with:
- 5-minute stale time
- No refetch on window focus
- Single retry on failure

**Provider:** `app/providers/QueryProvider.tsx`

## Patterns

### Pattern 1: React Query for Data Fetching (Client Components)

**Best for:** GET requests, data that needs caching, refetching, or real-time updates.

```tsx
'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import instance from '@/app/lib/axios-instance'

// Define service function
async function fetchUsers() {
  const { data } = await instance.get('/users')
  return data
}

// Use in component
export default function UsersPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  })

  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>

  return <div>{/* Render users */}</div>
}
```

### Pattern 2: Axios Direct Calls (Client Components)

**Best for:** Form submissions, mutations, one-off requests.

```tsx
'use client'

import { useState } from 'react'
import instance from '@/app/lib/axios-instance'
import { toast } from 'react-toastify'

export function CreateUserForm() {
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (formData: FormData) => {
    setLoading(true)
    try {
      const { data } = await instance.post('/users', formData)
      toast.success('User created successfully!')
      return data
    } catch (error: any) {
      // 422 errors are handled in component (validation)
      // Other errors are handled by axios interceptor
      if (error.response?.status === 422) {
        // Handle validation errors
        const errors = error.response.data.errors
        // Set form errors
      }
    } finally {
      setLoading(false)
    }
  }

  return <form onSubmit={handleSubmit}>{/* Form fields */}</form>
}
```

### Pattern 3: Server Actions (Server Components)

**Best for:** Server-side data fetching, mutations from server components.

```tsx
// app/services/user-service.ts
'use server'

import { cookies } from 'next/headers'

export async function getUsers() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value

  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store', // or 'force-cache' for static data
  })

  if (!response.ok) {
    throw new Error('Failed to fetch users')
  }

  return response.json()
}

// Use in Server Component
import { getUsers } from '@/app/services/user-service'

export default async function UsersPage() {
  const users = await getUsers()

  return <div>{/* Render users */}</div>
}
```

### Pattern 4: Server Actions with Mutations

```tsx
'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

export async function createUser(formData: FormData) {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value

  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/users`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: formData.get('name'),
      email: formData.get('email'),
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    return { error: error.message }
  }

  const data = await response.json()
  revalidatePath('/users') // Revalidate the users page
  return { success: true, data }
}
```

## Service Layer Structure

Organize your services by domain:

```
app/services/
├── user-service.ts      # User-related API calls
├── auth-service.ts      # Authentication API calls
├── product-service.ts   # Product-related API calls
└── types.ts            # Shared TypeScript types
```

## Error Handling

### Axios Interceptor (Automatic)

The axios instance automatically handles:
- **400**: Shows error toast
- **401**: Removes token, redirects to home
- **404**: Shows error toast, redirects to 404
- **422**: No toast (handled in component for validation)
- **409**: No toast (handled in component)
- **500**: Shows error toast, redirects to error page

### Manual Error Handling

For 422 validation errors, handle them in your component:

```tsx
try {
  await instance.post('/users', data)
} catch (error: any) {
  if (error.response?.status === 422) {
    const validationErrors = error.response.data.errors
    // { email: ['The email field is required'] }
    // Handle field-specific errors
  }
}
```

## Best Practices

1. **Use React Query** for data fetching in client components
2. **Use Server Actions** for server-side operations
3. **Create service files** to organize API calls
4. **Type your responses** with TypeScript interfaces
5. **Handle 422 errors** manually in forms
6. **Use query keys** consistently for React Query
7. **Revalidate paths** after mutations in Server Actions

## Examples

See the example files:
- `app/lib/axios-example.tsx` - Form handling with axios
- `app/services/user-service.ts` - Service layer example
- `app/services/auth-service.ts` - Authentication service example
