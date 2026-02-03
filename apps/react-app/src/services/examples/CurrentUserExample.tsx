/**
 * Example: Using useCurrentUser hook with React Query
 * 
 * This demonstrates how to fetch and display the current authenticated user
 */

import { useCurrentUser } from '@/services/auth-service'

export function CurrentUserExample() {
  const { data: user, isLoading, error, refetch } = useCurrentUser()

  if (isLoading) {
    return <div>Loading user...</div>
  }

  if (error) {
    return (
      <div>
        <p>Error loading user: {error.message}</p>
        <button onClick={() => refetch()}>Retry</button>
      </div>
    )
  }

  if (!user) {
    return <div>Not authenticated</div>
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Current User</h2>
      <div>
        <p><strong>ID:</strong> {user.id}</p>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Email:</strong> {user.email}</p>
        {user.created_at && (
          <p><strong>Created:</strong> {new Date(user.created_at).toLocaleDateString()}</p>
        )}
      </div>
      <button onClick={() => refetch()}>Refresh</button>
    </div>
  )
}

/**
 * Example: Protected Route Component
 * Shows how to use useCurrentUser to protect routes
 */
import { Navigate } from 'react-router-dom'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useCurrentUser()

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
