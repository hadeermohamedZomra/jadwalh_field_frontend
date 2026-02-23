import { createContext, useContext, useState } from 'react'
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
  const [hideSidebar, setHideSidebar] = useState(false)
  return (
    <LayoutContext.Provider value={{ hideSidebar, setHideSidebar }}>
      {children}
    </LayoutContext.Provider>
  )
}

export function useLayout() {
  return useContext(LayoutContext)
}
