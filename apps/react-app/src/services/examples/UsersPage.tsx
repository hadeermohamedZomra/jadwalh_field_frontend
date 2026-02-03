/**
 * Example: Component using React Query hooks
 * 
 * This demonstrates how to use the service layer in a React component
 */

import { useUsers, useCreateUser, useDeleteUser } from '../user-service'
import { useState } from 'react'
import { toast } from 'react-toastify'
import type { CreateUserDto } from '../types'

export function UsersPage() {
  const { data: users, isLoading, error, refetch } = useUsers()
  const createUser = useCreateUser()
  const deleteUser = useDeleteUser()
  const [formData, setFormData] = useState<CreateUserDto>({
    name: '',
    email: '',
  })
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    
    try {
      await createUser.mutateAsync(formData)
      toast.success('User created successfully!')
      setFormData({ name: '', email: '' })
    } catch (error: any) {
      if (error.response?.status === 422) {
        // Handle validation errors
        const validationErrors = error.response.data.errors || {}
        setErrors(validationErrors)
        
        // Show general message if available
        if (error.response.data.message) {
          toast.error(error.response.data.message)
        }
      }
    }
  }

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await deleteUser.mutateAsync(id)
        toast.success('User deleted successfully!')
      } catch (error) {
        toast.error('Failed to delete user')
      }
    }
  }

  if (isLoading) {
    return <div>Loading users...</div>
  }

  if (error) {
    return <div>Error loading users: {error.message}</div>
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Users</h1>

      {/* Create User Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '10px' }}>
          <input
            type="text"
            placeholder="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            style={{
              width: '100%',
              padding: '8px',
              border: errors.name ? '1px solid red' : '1px solid #ccc',
            }}
            required
          />
          {errors.name && (
            <div style={{ color: 'red', fontSize: '12px', marginTop: '5px' }}>
              {errors.name.map((msg, i) => (
                <div key={i}>{msg}</div>
              ))}
            </div>
          )}
        </div>
        <div style={{ marginBottom: '10px' }}>
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            style={{
              width: '100%',
              padding: '8px',
              border: errors.email ? '1px solid red' : '1px solid #ccc',
            }}
            required
          />
          {errors.email && (
            <div style={{ color: 'red', fontSize: '12px', marginTop: '5px' }}>
              {errors.email.map((msg, i) => (
                <div key={i}>{msg}</div>
              ))}
            </div>
          )}
        </div>
        <button type="submit" disabled={createUser.isPending}>
          {createUser.isPending ? 'Creating...' : 'Create User'}
        </button>
      </form>

      {/* Users List */}
      <div>
        <h2>Users List</h2>
        {users && users.length > 0 ? (
          <ul>
            {users.map((user) => (
              <li key={user.id} style={{ marginBottom: '10px' }}>
                <strong>{user.name}</strong> - {user.email}
                <button
                  onClick={() => handleDelete(user.id)}
                  disabled={deleteUser.isPending}
                  style={{ marginLeft: '10px' }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>No users found</p>
        )}
      </div>

      <button onClick={() => refetch()}>Refresh</button>
    </div>
  )
}
