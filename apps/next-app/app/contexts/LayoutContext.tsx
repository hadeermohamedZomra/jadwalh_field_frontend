'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

interface LayoutContextValue {
  hideSidebar: boolean
  setHideSidebar: (value: boolean) => void
}

const LayoutContext = createContext<LayoutContextValue>({
  hideSidebar: false,
  setHideSidebar: () => {},
})

export function LayoutProvider({ children }: { children: ReactNode }) {
  const [hideSidebarRequests, setHideSidebarRequests] = useState(0)

  const setHideSidebar = useCallback((value: boolean) => {
    setHideSidebarRequests((prev) => {
      if (value) return prev + 1
      return Math.max(0, prev - 1)
    })
  }, [])

  const value = useMemo(
    () => ({
      hideSidebar: hideSidebarRequests > 0,
      setHideSidebar,
    }),
    [hideSidebarRequests, setHideSidebar],
  )

  return (
    <LayoutContext.Provider value={value}>
      {children}
    </LayoutContext.Provider>
  )
}

export function useLayout() {
  return useContext(LayoutContext)
}
