import { ErrorBoundary as ReactErrorBoundary, type FallbackProps } from 'react-error-boundary'
import type { ReactNode } from 'react'
import { useIntl } from 'react-intl'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

function DefaultFallback({ error, resetErrorBoundary }: FallbackProps) {
  const {formatMessage} = useIntl()
  const message = error instanceof Error ? error.message : error ? String(error) : 'An unexpected error occurred'
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <button
        onClick={() => {
          resetErrorBoundary()
          window.location.href = '/'
        }}
        style={{
          marginTop: '1rem',
          padding: '0.5rem 1rem',
          cursor: 'pointer',
        }}
      >
        {formatMessage({ id: 'common.goBackHome' })}
      </button>
    </div>
  )
}

export function ErrorBoundary({ children, fallback }: Props) {
  return (
    <ReactErrorBoundary
      {...(fallback
        ? { fallback }
        : { FallbackComponent: DefaultFallback })}
      onError={(error, info) => {
        console.error('Error caught by boundary:', error, info)
      }}
    >
      {children}
    </ReactErrorBoundary>
  )
}
