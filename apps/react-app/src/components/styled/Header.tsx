import styled from 'styled-components'

export const HeaderContainer = styled.header`
  background-color: ${({ theme }) => theme.colors.black};
  color: ${({ theme }) => theme.colors.white};
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.xl}`};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  box-shadow: ${({ theme }) => theme.shadows.md};
  position: sticky;
  top: 0;
  z-index: 1000;
  height: 64px;
`

export const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`

export const LogoContainer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`

export const LogoIcon = styled.div`
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #f59e0b 0%, #f97316 100%);
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: ${({ theme }) => theme.colors.white};
  
  svg {
    width: 18px;
    height: 18px;
  }
`

export const CompanyName = styled.h1`
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  line-height: 28px;
  color: ${({ theme }) => theme.colors.white};
`

export const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`

export const SearchContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`

export const SearchInput = styled.input`
  background-color: ${({ theme }) => theme.colors.gray[800]};
  border: 1px solid ${({ theme }) => theme.colors.gray[700]};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md} ${theme.spacing.sm} 40px`};
  color: ${({ theme }) => theme.colors.white};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  width: 321px;
  transition: all 0.2s ease-in-out;
  height: 34px;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.gray[600]};
    background-color: ${({ theme }) => theme.colors.gray[700]};
  }

  &::placeholder {
    color: #6B7280;
    font-size: 14px;
    line-height: 20px;
  }
`

export const SearchIconWrapper = styled.div`
  position: absolute;
  left: ${({ theme }) => theme.spacing.md};
  color: white;
  pointer-events: none;
  display: flex;
  align-items: center;
  font-size: 16px;
`

export const IconButton = styled.button`
  background: transparent;
  border: none;
  color: ${({ theme }) => theme.colors.white};
  cursor: pointer;
  padding: ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease-in-out;
  width: 34px;
  height: 34px;
  font-size: 20px;

  &:hover {
    border:none;
  }

  &:active {
    border:none;
  }
  
  &:focus, &:focus-visible {
    outline: none;
    border:none;
}

  svg {
    width: 20px;
    height: 20px;
  }
`

export const UserAvatar = styled.div`
  width: 34px;
  height: 34px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: 2px solid ${({ theme }) => theme.colors.gray[700]};
  transition: border-color 0.2s ease-in-out;
  color: ${({ theme }) => theme.colors.white};

  &:hover {
    border-color: ${({ theme }) => theme.colors.gray[600]};
  }

  svg {
    width: 20px;
    height: 20px;
  }
`
