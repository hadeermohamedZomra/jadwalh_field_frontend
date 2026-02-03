/**
 * Example: Login Page using Auth Service
 * 
 * This demonstrates authentication with form handling
 */

'use client'

import { useLogin } from '@/app/services/auth-service'
import { useState } from 'react'
import { toast } from 'react-toastify'

export default function LoginPage() {
  const login = useLogin()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    try {
      await login.mutateAsync(formData)
      // Success handled by useLogin hook (redirects)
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
      // Other errors are handled by axios interceptor
    }
  }

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto' }}>
      <h1>Login</h1>
      
      <form onSubmit={handleSubmit}>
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

        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            style={{
              width: '100%',
              padding: '8px',
              border: errors.password ? '1px solid red' : '1px solid #ccc',
            }}
            required
          />
          {errors.password && (
            <div style={{ color: 'red', fontSize: '12px', marginTop: '5px' }}>
              {errors.password.map((msg, i) => (
                <div key={i}>{msg}</div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={login.isPending}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#0070f3',
            color: 'white',
            border: 'none',
            cursor: login.isPending ? 'not-allowed' : 'pointer',
          }}
        >
          {login.isPending ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  )
}
