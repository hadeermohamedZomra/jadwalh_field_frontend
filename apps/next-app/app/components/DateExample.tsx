'use client'

import { useDate } from '../hooks/useDate'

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
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Day.js Date Examples</h1>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Date Formatting</h2>
        <div className="space-y-2">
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
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Date Comparisons</h2>
        <div className="space-y-2">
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
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Current Date/Time</h2>
        <div>
          <strong>Now:</strong> {formatDateTime(now())}
        </div>
      </div>
    </div>
  )
}
