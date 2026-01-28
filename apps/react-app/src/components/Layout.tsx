import { Outlet, Link } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { LocaleSwitcher } from './LocaleSwitcher'

function Layout() {
  const intl = useIntl()

  return (
    <div>
      <nav style={{ padding: '1rem', borderBottom: '1px solid #ccc', display: 'flex', alignItems: 'center' }}>
        <Link to="/" style={{ marginRight: '1rem' }}>
          {intl.formatMessage({ id: 'nav.home' })}
        </Link>
        <Link to="/about" style={{ marginRight: '1rem' }}>
          {intl.formatMessage({ id: 'nav.about' })}
        </Link>
        <Link to="/contact" style={{ marginRight: '1rem' }}>
          {intl.formatMessage({ id: 'nav.contact' })}
        </Link>
        <LocaleSwitcher />
      </nav>
      <main style={{ padding: '1rem' }}>
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
