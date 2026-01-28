/**
 * Example: How to handle 422 validation errors in your components
 * 
 * The axios instance doesn't show toast for 422 errors, allowing you to
 * handle field-specific validation errors in your forms.
 */

'use client'

import { useState } from 'react'
import instance from './axios-instance'
import { toast } from 'react-toastify'

interface ValidationErrors {
  [field: string]: string[]
}

export function ExampleForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    try {
      const response = await instance.post('/auth/register', {
        email,
        password,
      })

      // Success - show toast
      toast.success('Registration successful!')
      // Handle success (redirect, etc.)
    } catch (error: any) {
      if (error.response?.status === 422) {
        // Handle validation errors
        const validationErrors = error.response.data.errors || {}
        setErrors(validationErrors)

        // Optionally show a general message
        if (error.response.data.message) {
          toast.error(error.response.data.message)
        }

        // Or show field-specific errors
        // The errors object typically looks like:
        // { email: ['The email field is required'], password: ['The password must be at least 8 characters'] }
      } else if (error.response?.status === 409) {
        // Handle conflict errors (e.g., duplicate email)
        toast.error(error.response.data.message || 'This resource already exists')
      } else {
        // Other errors are already handled by axios interceptor
        // But you can add additional handling here if needed
        console.error('Unexpected error:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={errors.email ? 'error' : ''}
        />
        {errors.email && (
          <div className="error-message">
            {errors.email.map((msg, i) => (
              <p key={i}>{msg}</p>
            ))}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={errors.password ? 'error' : ''}
        />
        {errors.password && (
          <div className="error-message">
            {errors.password.map((msg, i) => (
              <p key={i}>{msg}</p>
            ))}
          </div>
        )}
      </div>

      <button type="submit" disabled={loading}>
        {loading ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  )
}

/**
 * Alternative: Using React Hook Form with axios
 */
import { useForm } from 'react-hook-form'
import axiosInstance from './axios-instance'

interface FormData {
  email: string
  password: string
}

export function ExampleWithReactHookForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>()

  const onSubmit = async (data: FormData) => {
    try {
      await axiosInstance.post('/auth/register', data)
      toast.success('Registration successful!')
    } catch (error: any) {
      if (error.response?.status === 422) {
        // Set field-specific errors
        const validationErrors = error.response.data.errors || {}
        Object.keys(validationErrors).forEach((field) => {
          setError(field as keyof FormData, {
            type: 'server',
            message: validationErrors[field][0], // Take first error message
          })
        })
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} />
      {errors.email && <span>{errors.email.message}</span>}

      <input {...register('password')} />
      {errors.password && <span>{errors.password.message}</span>}

      <button type="submit" disabled={isSubmitting}>
        Submit
      </button>
    </form>
  )
}
