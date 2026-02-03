/**
 * Example: Client Component Form for Server Actions
 * 
 * This form component works with server actions
 */

'use client'

import { useState, useTransition } from 'react'
import { toast } from 'react-toastify'

interface UsersFormProps {
  onSubmit: (formData: FormData) => Promise<{ error?: string; errors?: any; success?: boolean }>
}

export function UsersForm({ onSubmit }: UsersFormProps) {
  const [isPending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrors({})
    
    const formData = new FormData(e.currentTarget)
    
    startTransition(async () => {
      const result = await onSubmit(formData)
      
      if (result.error) {
        toast.error(result.error)
        
        // Handle validation errors
        if (result.errors) {
          const fieldErrors: Record<string, string> = {}
          Object.keys(result.errors).forEach((field) => {
            fieldErrors[field] = result.errors[field][0] // Take first error
          })
          setErrors(fieldErrors)
        }
      } else if (result.success) {
        toast.success('User created successfully!')
        e.currentTarget.reset()
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
      <div style={{ marginBottom: '10px' }}>
        <input
          type="text"
          name="name"
          placeholder="Name"
          required
        />
        {errors.name && <span style={{ color: 'red' }}>{errors.name}</span>}
      </div>
      <div style={{ marginBottom: '10px' }}>
        <input
          type="email"
          name="email"
          placeholder="Email"
          required
        />
        {errors.email && <span style={{ color: 'red' }}>{errors.email}</span>}
      </div>
      <button type="submit" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create User'}
      </button>
    </form>
  )
}
