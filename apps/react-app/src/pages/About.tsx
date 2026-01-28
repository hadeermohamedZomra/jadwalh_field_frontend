import { Link } from 'react-router-dom'
import { useIntl } from 'react-intl'

function About() {
  const intl = useIntl()

  return (
    <div className="container">
      <h1>{intl.formatMessage({ id: 'nav.about' })}</h1>
      <p>This is the About page of the React application.</p>
      <nav>
        <Link to="/">{intl.formatMessage({ id: 'nav.home' })}</Link> |{' '}
        <Link to="/contact">{intl.formatMessage({ id: 'nav.contact' })}</Link>
      </nav>
    </div>
  )
}

export default About
