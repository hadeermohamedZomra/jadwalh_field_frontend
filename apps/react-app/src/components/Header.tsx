import React, { useState } from 'react'
import styled from 'styled-components'
import { FiSearch, FiBell, FiSettings, FiUser, FiShield } from 'react-icons/fi'

const HeaderContainer = styled.header`
  background-color: ${({ theme }) => theme.colors.black};
  color: ${({ theme }) => theme.colors.white};
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.xl}`};
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: ${({ theme }) => theme.shadows.md};
  position: sticky;
  top: 0;
  z-index: 1000;
`

const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`

const LogoContainer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`

const LogoIcon = styled.div`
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

const CompanyName = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: 600;
  margin: 0;
  color: ${({ theme }) => theme.colors.white};
`

const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`

const SearchContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`

const SearchInput = styled.input`
  background-color: ${({ theme }) => theme.colors.gray[800]};
  border: 1px solid ${({ theme }) => theme.colors.gray[700]};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md} ${theme.spacing.sm} 40px`};
  color: ${({ theme }) => theme.colors.white};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  width: 250px;
  transition: all 0.2s ease-in-out;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.gray[600]};
    background-color: ${({ theme }) => theme.colors.gray[700]};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray[400]};
  }
`

const SearchIconWrapper = styled.div`
  position: absolute;
  left: ${({ theme }) => theme.spacing.md};
  color: ${({ theme }) => theme.colors.gray[400]};
  pointer-events: none;
  display: flex;
  align-items: center;
  font-size: 16px;
`

const IconButton = styled.button`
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
  width: 40px;
  height: 40px;
  font-size: 20px;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray[800]};
  }

  &:active {
    background-color: ${({ theme }) => theme.colors.gray[700]};
  }

  svg {
    width: 20px;
    height: 20px;
  }
`

const UserAvatar = styled.div`
  width: 40px;
  height: 40px;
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

interface HeaderProps {
  companyName?: string
  onSearch?: (query: string) => void
  onNotificationsClick?: () => void
  onSettingsClick?: () => void
  onUserClick?: () => void
}

export function Header({
  companyName = 'Company Name',
  onSearch,
  onNotificationsClick,
  onSettingsClick,
  onUserClick,
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    onSearch?.(value)
  }

  return (
    <HeaderContainer>
      <LeftSection>
        <LogoContainer>
          <LogoIcon>
            <FiShield />
          </LogoIcon>
          <CompanyName>{companyName}</CompanyName>
        </LogoContainer>
      </LeftSection>

      <RightSection>
        <SearchContainer>
          <SearchIconWrapper>
            <FiSearch />
          </SearchIconWrapper>
          <SearchInput
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </SearchContainer>

        <IconButton onClick={onNotificationsClick} aria-label="Notifications">
          <FiBell />
        </IconButton>

        <IconButton onClick={onSettingsClick} aria-label="Settings">
          <FiSettings />
        </IconButton>

        <UserAvatar onClick={onUserClick} aria-label="User profile">
          <FiUser />
        </UserAvatar>
      </RightSection>
    </HeaderContainer>
  )
}
