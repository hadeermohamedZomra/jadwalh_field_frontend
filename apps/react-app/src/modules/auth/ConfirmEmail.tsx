import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate, Navigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useMutation } from '@tanstack/react-query'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { ErrorMessage } from '@hookform/error-message'
import { authService } from '../../services/auth-service'
import type { VerifyOtpInputs } from '../../services/types'
import { SyncfusionButton, SyncfusionOtpInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { RegisterStepper } from './register/RegisterStepper'
import { AuthBackButton } from './AuthBackButton'
import { setAuth, selectIsAuthenticated } from '../../store/auth.slice'
import { loadRegistrationFromStorage, getRegistrationStepRoute, getRegistration, setRegistrationData } from '../../store/registration.slice'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'

interface ConfirmEmailProps {
  isRegister: boolean
}

interface OtpForm {
  otp: string
}

export function ConfirmEmail({ isRegister }: ConfirmEmailProps) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { formatMessage } = useIntl()
  const [email, setEmail] = useState('')
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const registration = useSelector(getRegistration)

  // From step 3 (business) onward, user cannot return to step 2 (including via URL)
  if (isRegister && isAuthenticated && registration.currentStep >= 4) {
    const route = getRegistrationStepRoute(registration.currentStep) ?? '/register/business'
    return <Navigate to={route} replace />
  }

  useEffect(() => {
    const stored = localStorage.getItem('email')
    if (stored) setEmail(stored)
  }, [])

  const methods = useForm<OtpForm>({ mode: 'onSubmit', defaultValues: { otp: '' } })
  const { control, handleSubmit, formState: { errors, isValid }, setError, clearErrors } = methods

  const { mutateAsync: verify, isPending } = useMutation({
    mutationFn: (data: VerifyOtpInputs) => authService.verifyOtp(data),
    onSuccess: (data) => {
      const tenant = data.user?.tenants?.[0]?.tenant ?? null
      dispatch(setAuth({ token: data.token, tenant }))

      if (data.redirect_to === 3 && data.data?.invitation_code) {
        navigate(`/i/${data.data.invitation_code}`)
        return
      }

      // Login: user had started registration but stopped; verify returns provisioning_status on the tenant
      const provisioningStatus = data.user?.tenants?.[0]?.provisioning_status
      if (!isRegister && provisioningStatus !== undefined) {
        if (provisioningStatus === 1) {
          // Resume registration at step 3 (business) – init store like normal registration
          dispatch(
            setRegistrationData({
              currentStep: 4,
              isComplete: false,
              firstName: data.user?.first_name ?? '',
              lastName: data.user?.last_name ?? '',
              email: data.user?.email ?? email ?? '',
            })
          )
          navigate('/register/business', { replace: true })
          return
        }
        if (provisioningStatus === 2) {
          // Provisioning in progress – show loader (finished page)
          navigate('/register/referral?showLoaderPage=true', { replace: true })
          return
        }
        // provisioning_status === 3 or other: go to app
        navigate('/', { replace: true })
        return
      }

      const progress = loadRegistrationFromStorage()
      if (progress && progress.isComplete === false && typeof progress.currentStep === 'number') {
        const route = getRegistrationStepRoute(progress.currentStep)
        if (route) {
          navigate(route)
          return
        }
      }
      if (isRegister) navigate('/register/business')
      else navigate('/')
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { errors?: { otp?: string[]; code?: string[] }; error?: string } } }
      const errs = e?.response?.data?.errors
      const msg = errs?.otp?.[0] ?? errs?.code?.[0] ?? e?.response?.data?.error ?? formatMessage({ id: 'auth.errorGeneric' })
      setError('otp', { message: msg })
    },
  })

  const { mutateAsync: resend, isPending: resendPending } = useMutation({
    mutationFn: () => authService.signIn('resend', { email }),
    onSuccess: () => {
      toast.success(formatMessage({ id: 'auth.resendCodeCompleted' }))
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { errors?: { email?: string[] } } } }
      setError('otp', { message: e?.response?.data?.errors?.email?.[0] ?? formatMessage({ id: 'auth.errorGeneric' }) })
    },
  })

  const onSubmit = (data: OtpForm) => {
    verify({ email: email!, otp: data.otp })
  }

  if (!email) {
    return (
      <div className="text-center text-gray-600">
        {formatMessage({ id: 'auth.noEmailFound' })} —{' '}
        <button
          type="button"
          className="text-[#060606]"
          onClick={() => navigate(isRegister ? '/register/email' : '/login/email')}
        >
          {formatMessage({ id: 'auth.goBack' })}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      {isRegister && <RegisterStepper currentStep={2} />}
      <div className="flex items-center gap-3">
        {isRegister && <AuthBackButton to="/register/email" />}
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.confirmEmailTitle' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.enterOTPText' }, { email })}
      </p>

      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.resendCodeText' })}{' '}
        <button
          type="button"
          className="text-[#060606] font-medium hover:underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center gap-1.5"
          onClick={() => {
            clearErrors('otp')
            resend()
          }}
          disabled={resendPending}
        >
          {resendPending && (
            <span
              className="inline-block w-3 h-3 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
              aria-hidden
            />
          )}
          {resendPending
            ? formatMessage({ id: 'auth.sendingCode' })
            : formatMessage({ id: 'auth.resendCodeLink' })}
        </button>
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="w-full">
            <Controller
              name="otp"
              control={control}
              rules={{
                required: formatMessage({ id: 'auth.otpRequired' }),
                pattern: {
                  value: /^\d{3}$/,
                  message: formatMessage({ id: 'auth.otpInvalid' }),
                },
              }}
              render={({ field }) => (
                <SyncfusionOtpInput
                  length={3}
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v)
                    clearErrors('otp')
                  }}
                  onFocus={() => clearErrors('otp')}
                  placeholder="_"
                  error={!!errors.otp}
                  aria-label={formatMessage({ id: 'auth.enterOTPText' }, { email: '' })}
                  className="w-full"
                />
              )}
            />
          </div>
          <div className="flex justify-center w-full mt-1">
            <ErrorMessage
              errors={errors}
              name="otp"
              render={({ message }) => (
                <FieldErrorMessage
                  message={message}
                  className="text-center max-w-sm justify-center mt-1"
                  role="alert"
                />
              )}
            />
          </div>

          <SyncfusionButton
            type="submit"
            variant="primary"
            style={{ minWidth: 120 }}
            disabled={isPending}
            data-testid="verify-otp-submit"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {isPending && (
                <span
                  className="inline-block w-3.5 h-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
                  aria-hidden
                />
              )}
              {isPending
                ? formatMessage({ id: 'auth.verifying' })
                : formatMessage({ id: 'auth.verifyAndContinue' })}
            </span>
          </SyncfusionButton>
        </form>
      </FormProvider>

      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.changeEmail' })}{' '}
        <button
          type="button"
          className="text-[#060606] font-medium hover:underline"
          onClick={() => navigate(isRegister ? '/register/email' : '/login/email')}
        >
          {formatMessage({ id: 'auth.changeEmailLink' })}
        </button>
      </p>
    </div>
  )
}
