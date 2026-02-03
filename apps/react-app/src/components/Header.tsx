import React, { useState } from 'react'
import { FiSearch, FiUser, FiShield } from 'react-icons/fi'
import { IoSettingsOutline } from 'react-icons/io5'
import { GoBell } from 'react-icons/go'
import { BsInfoCircle } from 'react-icons/bs'
import {
  HeaderContainer,
  LeftSection,
  LogoContainer,
  LogoIcon,
  CompanyName,
  RightSection,
  SearchContainer,
  SearchInput,
  SearchIconWrapper,
  IconButton,
  UserAvatar,
} from './styled/Header'

export interface HeaderProps {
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
          <GoBell />
        </IconButton>

        <IconButton onClick={onNotificationsClick} aria-label="Notifications">
          <BsInfoCircle />
        </IconButton>

        <IconButton onClick={onSettingsClick} aria-label="Settings">
          <IoSettingsOutline />
        </IconButton>

        <UserAvatar onClick={onUserClick} aria-label="User profile">
          <FiUser />
        </UserAvatar>
      </RightSection>
    </HeaderContainer>
  )
}
