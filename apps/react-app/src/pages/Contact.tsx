import { Link } from 'react-router-dom'
import { useIntl } from 'react-intl'

function Contact() {
  const intl = useIntl()

  return (
    <div className="container">
      <h1>{intl.formatMessage({ id: 'nav.contact' })}</h1>
      <p>Get in touch with us!</p>
      <nav>
        <Link to="/">{intl.formatMessage({ id: 'nav.home' })}</Link> |{' '}
        <Link to="/about">{intl.formatMessage({ id: 'nav.about' })}</Link>
      </nav>
    </div>
  )
}

export default Contact
