import { ThemeProvider as StyledThemeProvider } from 'styled-components'
import type { ReactNode } from 'react'
import { theme } from '../theme'

interface ThemeProviderProps {
  children: ReactNode
}

/**
 * Styled Components Theme Provider
 * Provides theme to all styled components
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <StyledThemeProvider theme={theme}>{children}</StyledThemeProvider>
  )
}
