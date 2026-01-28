import styled from 'styled-components'

interface ContainerProps {
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
  padding?: boolean
}

export const Container = styled.div<ContainerProps>`
  width: 100%;
  max-width: ${({ maxWidth = 'xl' }) => {
    const widths = {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      full: '100%',
    }
    return widths[maxWidth]
  }};
  margin: 0 auto;
  padding: ${({ padding = true, theme }) =>
    padding ? theme.spacing.md : '0'};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ padding = true, theme }) =>
      padding ? theme.spacing.lg : '0'};
  }
`
