import { ErrorBoundary as ReactErrorBoundary, type FallbackProps } from 'react-error-boundary'
import type { ReactNode } from 'react'
import { useState } from 'react'

/** Captured error info from onError - componentStack is only available there */
let lastErrorInfo: { componentStack?: string } = {}

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

function DefaultFallback({ error, resetErrorBoundary }: FallbackProps) {
  const [showStack, setShowStack] = useState(false)

  const message = error instanceof Error ? error.message : error ? String(error) : 'An unexpected error occurred'
  const errorName = error instanceof Error ? error.name : 'Error'
  const stack = error instanceof Error ? error.stack : undefined
  const componentStack = lastErrorInfo.componentStack

  const handleTryAgain = () => {
    lastErrorInfo = {}
    resetErrorBoundary()
  }

  const handleGoHome = () => {
    lastErrorInfo = {}
    resetErrorBoundary()
    window.location.href = '/'
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{
        minHeight: 'var(--app-viewport-height)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden"
        style={{
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        }}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-red-50 border-b border-red-100">
          <div className="flex items-start gap-4">
            <div
              className="flex-shrink-0 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center"
              aria-hidden
            >
              <svg
                className="w-6 h-6 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-semibold text-gray-900">Something went wrong</h1>
              <p className="mt-1 text-sm text-gray-600">
                An error occurred while rendering. Details are below.
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-5">
          {/* Error summary */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Error
            </h2>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 font-mono text-sm">
              <p className="text-red-600 font-medium">
                {errorName}{message ? ': ' : ''}{message}
              </p>
            </div>
          </div>

          {/* Component stack - where the error occurred */}
          {componentStack && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Error location (component stack)
              </h2>
              <pre
                className="rounded-lg bg-gray-900 text-gray-100 p-4 text-xs overflow-x-auto overflow-y-auto max-h-40 font-mono leading-relaxed whitespace-pre-wrap break-words"
                dir="ltr"
              >
                {componentStack.trim()}
              </pre>
            </div>
          )}

          {/* Stack trace - collapsible */}
          {stack && (
            <div>
              <button
                type="button"
                onClick={() => setShowStack((s) => !s)}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 rounded"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${showStack ? 'rotate-90' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                {showStack ? 'Hide stack trace' : 'Show stack trace'}
              </button>
              {showStack && (
                <pre
                  className="mt-2 rounded-lg bg-gray-900 text-gray-100 p-4 text-xs overflow-x-auto overflow-y-auto max-h-48 font-mono leading-relaxed whitespace-pre-wrap break-words"
                  dir="ltr"
                >
                  {stack}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleTryAgain}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-600 transition-colors"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={handleGoHome}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-colors"
          >
            Go back to home
          </button>
        </div>
      </div>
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
        lastErrorInfo = { componentStack: info?.componentStack }
        if (typeof console !== 'undefined' && console.error) {
          console.error('Error caught by boundary:', error, info)
        }
      }}
    >
      {children}
    </ReactErrorBoundary>
  )
}
