import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch } from 'react-redux'
import { useGoogleAuth, type GoogleAccountNotFoundPayload } from '../../hooks/useGoogleAuth'
import { SyncfusionButton } from '@jadwalh-field/ui'
import { setGoogleData } from '../../store/googleData.slice'
import { loadRegistrationFromStorage, getRegistrationStepRoute } from '../../store/registration.slice'

const REGISTER_STEP_ROUTES: Record<number, string> = {
  4: '/register/business',
  5: '/register/company-size',
  6: '/register/goals',
  7: '/register/focus',
  8: '/register/referral',
}

interface LoginOptionsProps {
  isRegister: boolean
}

export function LoginOptions({ isRegister }: LoginOptionsProps) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { formatMessage } = useIntl()
  const [error, setError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [accountNotFoundPayload, setAccountNotFoundPayload] = useState<GoogleAccountNotFoundPayload | null>(null)
  const { handleGoogleAuth } = useGoogleAuth(isRegister, setError, setErrorMessage, setAccountNotFoundPayload)

  useEffect(() => {
    if (!isRegister) return
    const progress = loadRegistrationFromStorage()
    if (progress && progress.isComplete === false && typeof progress.currentStep === 'number') {
      const route = getRegistrationStepRoute(progress.currentStep)
      if (route) navigate(route, { replace: true })
    }
  }, [isRegister, navigate])

  const loginPath = '/login'
  const registerPath = '/register'

  const clearError = () => {
    setError(false)
    setErrorMessage('')
    setAccountNotFoundPayload(null)
  }

  const handleCreateAccount = () => {
    if (accountNotFoundPayload) {
      dispatch(setGoogleData({ ...accountNotFoundPayload, expire_token: String(accountNotFoundPayload.expire_token) }))
    }
    navigate('/register')
  }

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
        <p className="text-sm text-red-600" role="alert">
          {accountNotFoundPayload ? (() => {
            const dotIdx = errorMessage.indexOf('. ')
            const arabicIdx = errorMessage.indexOf('، ')
            const idx = dotIdx !== -1 ? dotIdx : arabicIdx
            if (idx === -1) return errorMessage
            const statement = errorMessage.slice(0, idx + 1)
            const question = errorMessage.slice(idx + 2)
            return (
              <>
                {statement}{' '}
                <button
                  type="button"
                  onClick={handleCreateAccount}
                  className="underline hover:no-underline text-black cursor-pointer"
                >
                  {question}
                </button>
              </>
            )
          })() : errorMessage}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <SyncfusionButton
          variant="primary"
          fullWidth
          onClick={() => {
            clearError()
            handleGoogleAuth()
          }}
        >
          {isRegister
            ? formatMessage({ id: 'auth.signUpWithGoogle' })
            : formatMessage({ id: 'auth.signInWithGoogle' })}
        </SyncfusionButton>
        <SyncfusionButton
          variant="outline"
          fullWidth
          onClick={() => {
            clearError()
            navigate(isRegister ? `${registerPath}/email` : `${loginPath}/email`)
          }}
          data-testid="login-with-email"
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
            <Link
              to={loginPath}
              className="text-[#060606] font-medium hover:underline"
              onClick={clearError}
            >
              {formatMessage({ id: 'auth.logInHere' })}
            </Link>
          </>
        ) : (
          <>
            {formatMessage({ id: 'auth.dontHaveAccount' })}{' '}
            <Link
              to={registerPath}
              className="text-[#060606] font-medium hover:underline"
              onClick={clearError}
            >
              {formatMessage({ id: 'auth.registerHere' })}
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
