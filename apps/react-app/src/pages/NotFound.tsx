import { Link } from 'react-router-dom'
import { useIntl } from 'react-intl'

function NotFound() {
  const intl = useIntl()

  return (
    <div className="container">
      <h1>404 - {intl.formatMessage({ id: 'page.notFound' })}</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/">Go back to {intl.formatMessage({ id: 'nav.home' })}</Link>
    </div>
  )
}

export default NotFound
