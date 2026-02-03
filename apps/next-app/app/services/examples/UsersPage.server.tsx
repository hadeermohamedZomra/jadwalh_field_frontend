/**
 * Example: Server Component using Server Actions
 * 
 * This demonstrates how to use server actions in a server component
 */

import { getUsers, createUser } from '../user-service.server'
import { UsersForm } from './UsersForm.client'

export default async function UsersPage() {
  // Fetch users on the server
  const users = await getUsers()

  // Server Action handler
  async function handleCreateUser(formData: FormData) {
    'use server'
    
    const userData = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
    }

    const result = await createUser(userData)
    
    if (result.error) {
      return { error: result.error, errors: result.errors }
    }

    return { success: true }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Users</h1>

      {/* Client component for form (needs interactivity) */}
      <UsersForm onSubmit={handleCreateUser} />

      {/* Server-rendered users list */}
      <div>
        <h2>Users List</h2>
        {users && users.length > 0 ? (
          <ul>
            {users.map((user) => (
              <li key={user.id} style={{ marginBottom: '10px' }}>
                <strong>{user.name}</strong> - {user.email}
              </li>
            ))}
          </ul>
        ) : (
          <p>No users found</p>
        )}
      </div>
    </div>
  )
}
