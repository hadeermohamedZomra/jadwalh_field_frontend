import { Outlet, Link } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { LocaleSwitcher } from './LocaleSwitcher'
import { Header } from './Header'
import styled from 'styled-components'

const LayoutContainer = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  width: 100%;
`

const NavContainer = styled.nav`
  padding: ${({ theme }) => theme.spacing.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[300]};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  background-color: ${({ theme }) => theme.colors.white};
`

const NavLink = styled(Link)`
  color: ${({ theme }) => theme.colors.gray[700]};
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease-in-out;

  &:hover {
    color: ${({ theme }) => theme.colors.primary};
  }
`

const MainContent = styled.main`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.lg};
`

function Layout() {
  const intl = useIntl()

  return (
    <LayoutContainer>
      <Header />
      <NavContainer>
        <NavLink to="/">
          {intl.formatMessage({ id: 'nav.home' })}
        </NavLink>
        <NavLink to="/about">
          {intl.formatMessage({ id: 'nav.about' })}
        </NavLink>
        <NavLink to="/contact">
          {intl.formatMessage({ id: 'nav.contact' })}
        </NavLink>
        <LocaleSwitcher />
      </NavContainer>
      <MainContent>
        <Outlet />
      </MainContent>
    </LayoutContainer>
  )
}

export default Layout
