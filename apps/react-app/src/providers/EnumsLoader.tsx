import { useEffect, useRef, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSelector } from 'react-redux'
import { getLangState } from '@/store/lang.slice'
import { useGetEnums } from '@/services/global-service'

/**
 * Fetches enums at app startup and syncs them to Redux.
 * Mount this as early as possible (inside Redux + Query providers) so enums are ready for the rest of the app.
 */
export function EnumsLoader({ children }: { children: ReactNode }) {
  useGetEnums()

  const queryClient = useQueryClient()
  const { lang } = useSelector(getLangState)
  const isFirst = useRef(true)

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      return
    }
    queryClient.invalidateQueries()
  }, [lang, queryClient])

  return <>{children}</>
}
