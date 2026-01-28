import styled from 'styled-components'

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'success'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
}

export const Button = styled.button<ButtonProps>`
  font-family: ${({ theme }) => theme.fonts.sans};
  font-size: ${({ theme, size = 'md' }) => {
    const sizes = {
      sm: theme.fontSizes.sm,
      md: theme.fontSizes.base,
      lg: theme.fontSizes.lg,
    }
    return sizes[size]
  }};
  font-weight: 500;
  padding: ${({ theme, size = 'md' }) => {
    const paddings = {
      sm: `${theme.spacing.sm} ${theme.spacing.md}`,
      md: `${theme.spacing.md} ${theme.spacing.lg}`,
      lg: `${theme.spacing.lg} ${theme.spacing.xl}`,
    }
    return paddings[size]
  }};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  width: ${({ fullWidth }) => (fullWidth ? '100%' : 'auto')};

  background-color: ${({ theme, variant = 'primary' }) => {
    const colors = {
      primary: theme.colors.primary,
      secondary: theme.colors.secondary,
      danger: theme.colors.danger,
      success: theme.colors.success,
    }
    return colors[variant]
  }};
  color: ${({ theme }) => theme.colors.white};

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
    box-shadow: ${({ theme }) => theme.shadows.md};
  }

  &:active {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`
