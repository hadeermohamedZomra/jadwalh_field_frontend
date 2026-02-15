import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useGoogleAuth } from '../../hooks/useGoogleAuth'
import { SyncfusionButton } from '@jadwalh-field/ui'

interface LoginOptionsProps {
  isRegister: boolean
}

export function LoginOptions({ isRegister }: LoginOptionsProps) {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const [error, setError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const { handleGoogleAuth } = useGoogleAuth(isRegister, setError, setErrorMessage)

  const loginPath = '/login'
  const registerPath = '/register'

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <h2 className="text-xl font-semibold text-gray-900">
        {isRegister
          ? formatMessage({ id: 'auth.createNewAccount' })
          : formatMessage({ id: 'auth.signIn' })}
      </h2>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.chooseRegistrationMethod' })}
      </p>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          <p className="mb-2">{errorMessage}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="text-[#060606] font-medium hover:underline"
              onClick={() => {
                setError(false)
                setErrorMessage('')
              }}
            >
              {formatMessage({ id: 'auth.tryAgain' })}
            </button>
            <span className="text-red-600">·</span>
            <button
              type="button"
              className="text-[#060606] font-medium hover:underline"
              onClick={() => {
                setError(false)
                setErrorMessage('')
                navigate(isRegister ? loginPath : registerPath)
              }}
            >
              {isRegister
                ? formatMessage({ id: 'auth.logInHere' })
                : formatMessage({ id: 'auth.registerHere' })}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <SyncfusionButton
          variant="primary"
          fullWidth
          onClick={handleGoogleAuth}
        >
          {isRegister
            ? formatMessage({ id: 'auth.signUpWithGoogle' })
            : formatMessage({ id: 'auth.signInWithGoogle' })}
        </SyncfusionButton>
        <SyncfusionButton
          variant="outline"
          fullWidth
          onClick={() => navigate(isRegister ? `${registerPath}/email` : `${loginPath}/email`)}
        >
          {isRegister
            ? formatMessage({ id: 'auth.signUpWithEmail' })
            : formatMessage({ id: 'auth.signInWithEmail' })}
        </SyncfusionButton>
      </div>

      {isRegister && (
        <p className="text-sm text-gray-500">
          {formatMessage({ id: 'auth.noMembershipRequired' })}
        </p>
      )}

      <p className="text-sm text-gray-600">
        {isRegister ? (
          <>
            {formatMessage({ id: 'auth.alreadyHaveAccount' })}{' '}
            <Link to={loginPath} className="text-[#060606] font-medium hover:underline">
              {formatMessage({ id: 'auth.logInHere' })}
            </Link>
          </>
        ) : (
          <>
            {formatMessage({ id: 'auth.dontHaveAccount' })}{' '}
            <Link to={registerPath} className="text-[#060606] font-medium hover:underline">
              {formatMessage({ id: 'auth.registerHere' })}
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
