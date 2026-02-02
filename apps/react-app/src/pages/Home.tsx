import { useIntl } from 'react-intl'

function Home() {
  const intl = useIntl()

  return (
    <div className="container">
      <div>
        <h1>{intl.formatMessage({ id: 'nav.home' })}</h1>
      </div>
    </div>
  )
}

export default Home
