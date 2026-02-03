import { useIntl } from 'react-intl'
import { SyncfusionInput, SyncfusionSelect } from '@jadwalh-field/ui'

function Home() {
  const intl = useIntl()

  return (
    <div className="container">
      <div>
        <h1>{intl.formatMessage({ id: 'nav.home' })}</h1>
        <SyncfusionInput type="text" placeholder="Enter your name" />
        <SyncfusionSelect dataSource={[{ value: '1', text: 'Option 1' }, { value: '2', text: 'Option 2' }]} placeholder="Select an option" />
      </div>
    </div>
  )
}

export default Home
