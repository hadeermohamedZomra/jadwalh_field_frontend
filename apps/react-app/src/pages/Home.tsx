import { Link } from 'react-router-dom'
import { useIntl } from 'react-intl'
import reactLogo from '../assets/react.svg'
import viteLogo from '/vite.svg'

function Home() {
  const intl = useIntl()

  return (
    <div className="container">
      <div>
        <h1>{intl.formatMessage({ id: 'nav.home' })}</h1>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>{intl.formatMessage({ id: 'app.title' })}</h1>
      <div className="card">
        <p>{intl.formatMessage({ id: 'app.welcome' })}</p>
        <nav>
          <Link to="/about">{intl.formatMessage({ id: 'nav.about' })}</Link> |{' '}
          <Link to="/contact">{intl.formatMessage({ id: 'nav.contact' })}</Link>
        </nav>
      </div>
    </div>
  )
}

export default Home
