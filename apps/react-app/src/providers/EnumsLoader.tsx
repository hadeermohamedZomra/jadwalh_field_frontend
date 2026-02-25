import type { ReactNode } from 'react'
import { useGetEnums } from '@/services/global-service'

/**
 * Fetches enums at app startup and syncs them to Redux.
 * Mount this as early as possible (inside Redux + Query providers) so enums are ready for the rest of the app.
 */
export function EnumsLoader({ children }: { children: ReactNode }) {
  useGetEnums()
  return <>{children}</>
}
