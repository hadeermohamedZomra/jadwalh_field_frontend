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


const MainContent = styled.main`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.lg};
  border-top-right-radius: 16px;
  border-top-left-radius: 16px;
  background-color: #EEEEEE;
`;

function Layout() {
  const intl = useIntl()

  return (
    <LayoutContainer>
      <Header />
      <MainContent>
        <Outlet />
      </MainContent>
    </LayoutContainer>
  )
}

export default Layout
