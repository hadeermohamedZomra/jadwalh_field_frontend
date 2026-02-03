/**
 * Example: Form using direct axios call
 * 
 * This demonstrates form handling without React Query
 * Useful for one-off submissions or when you don't need caching
 */

import { useState } from 'react'
import instance from '@/lib/axios-instance'
import { toast } from 'react-toastify'
import type { CreateUserDto } from '../types'

export function CreateUserForm() {
  const [formData, setFormData] = useState<CreateUserDto>({
    name: '',
    email: '',
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    try {
      const { data } = await instance.post('/users', formData)
      toast.success('User created successfully!')
      setFormData({ name: '', email: '' })
      // Optionally call a callback or navigate
      // onSuccess?.(data)
    } catch (error: any) {
      if (error.response?.status === 422) {
        // Handle validation errors
        const validationErrors = error.response.data.errors || {}
        setErrors(validationErrors)
        
        // Show general message if available
        if (error.response.data.message) {
          toast.error(error.response.data.message)
        }
      } else if (error.response?.status === 409) {
        // Handle conflict errors (e.g., duplicate email)
        toast.error(error.response.data.message || 'This resource already exists')
      }
      // Other errors are handled by axios interceptor
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: '400px' }}>
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="name">Name</label>
        <input
          id="name"
          type="text"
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

      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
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

      <button
        type="submit"
        disabled={loading}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: '#0070f3',
          color: 'white',
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Creating...' : 'Create User'}
      </button>
    </form>
  )
}
