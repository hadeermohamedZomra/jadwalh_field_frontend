import { useDate } from '../hooks/useDate'
import { Container, Card, CardHeader, CardTitle, CardBody } from './styled'

export function DateExample() {
  const {
    formatDate,
    formatRelativeTime,
    formatHumanDate,
    formatDateTime,
    isToday,
    isPast,
    isFuture,
    now,
  } = useDate()

  const sampleDate = now()
  const pastDate = sampleDate.subtract(2, 'day')
  const futureDate = sampleDate.add(2, 'day')

  return (
    <Container maxWidth="lg" padding>
      <h1>Day.js Date Examples</h1>

      <Card style={{ marginBottom: '2rem' }}>
        <CardHeader>
          <CardTitle>Date Formatting</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <strong>Default format:</strong> {formatDate(sampleDate)}
            </div>
            <div>
              <strong>Custom format (DD/MM/YYYY):</strong>{' '}
              {formatDate(sampleDate, 'DD/MM/YYYY')}
            </div>
            <div>
              <strong>Human readable:</strong> {formatHumanDate(sampleDate)}
            </div>
            <div>
              <strong>Date and time:</strong> {formatDateTime(sampleDate)}
            </div>
            <div>
              <strong>Relative time:</strong> {formatRelativeTime(pastDate)}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card style={{ marginBottom: '2rem' }}>
        <CardHeader>
          <CardTitle>Date Comparisons</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <strong>Is today:</strong> {isToday(sampleDate) ? 'Yes' : 'No'}
            </div>
            <div>
              <strong>Is past:</strong> {isPast(pastDate) ? 'Yes' : 'No'}
            </div>
            <div>
              <strong>Is future:</strong> {isFuture(futureDate) ? 'Yes' : 'No'}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Date/Time</CardTitle>
        </CardHeader>
        <CardBody>
          <div>
            <strong>Now:</strong> {formatDateTime(now())}
          </div>
        </CardBody>
      </Card>
    </Container>
  )
}
