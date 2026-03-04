import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate, Navigate } from 'react-router-dom'
import { useIntl, FormattedMessage } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { useMutation } from '@tanstack/react-query'
import { ErrorMessage } from '@hookform/error-message'
import { Link } from 'react-router-dom'
import { SyncfusionButton, SyncfusionInput, PhoneInput, FieldErrorMessage } from '@jadwalh-field/ui'
import type { SignInInputs } from '../../../services/types'
import { getBrowserDialCode } from '@jadwalh-field/utils'
import { authService, useCountries } from '../../../services/auth-service'
import { getGoogleData, resetGoogleData } from '../../../store/googleData.slice'
import { selectIsAuthenticated } from '../../../store/auth.slice'
import { getRegistration, setRegistrationData, getRegistrationStepRoute } from '../../../store/registration.slice'
import { setAuth } from '../../../store/auth.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Normalize phone code to +prefix (e.g. "966" -> "+966"). */
function toPlusCode(raw: string): string {
  if (!raw) return getBrowserDialCode()
  return raw.startsWith('+') ? raw : `+${raw}`
}

export function RegisterPersonalInfo() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const googleData = useSelector(getGoogleData)
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const registration = useSelector(getRegistration)

  // From step 3 (business) onward, user cannot return to step 1 or 2 (including via URL). Store uses 4 for business.
  if (isAuthenticated && registration.currentStep >= 4) {
    const route = getRegistrationStepRoute(registration.currentStep) ?? '/register/business'
    return <Navigate to={route} replace />
  }
  const { data: countriesList } = useCountries()
  const countryOptions =
    countriesList?.map((c) => ({
      value: toPlusCode(c.country_phone_code_label ?? c.phone_code),
      text: `${c.name} (${toPlusCode(c.country_phone_code_label ?? c.phone_code)})`,
    })) ?? []

  const methods = useForm<SignInInputs & { phone_code?: string; phone_number?: string }>({
    mode: 'onChange',
    defaultValues: {
      first_name: googleData?.first_name ?? '',
      last_name: googleData?.last_name ?? '',
      email: googleData?.email ?? '',
      phone_code: getBrowserDialCode(),
      phone_number: '',
    },
  })
  const { control, handleSubmit, formState: { errors, isValid }, clearErrors, setError } = methods

  const { mutateAsync: signUp, isPending: signUpPending } = useMutation({
    mutationFn: (payload: {
      first_name: string
      last_name: string
      phone_country_code: string
      phone_national_number: string
      email: string
    }) => authService.signUp(payload),
    onSuccess: (_, payload) => {
      dispatch(setRegistrationData({
        firstName: payload.first_name,
        lastName: payload.last_name,
        email: payload.email,
        phone: `${payload.phone_country_code}${payload.phone_national_number}`,
        phoneCode: payload.phone_country_code,
      }))
      if (payload.email) localStorage.setItem('email', payload.email)
      navigate('/register/verify-email')
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { errors?: Record<string, string[]>; error?: string; message?: string } } }
      const errorsData = e?.response?.data?.errors
      const msg = e?.response?.data?.error ?? e?.response?.data?.message
      if (errorsData) {
        if (errorsData.email?.[0]) setError('email', { message: errorsData.email[0] })
        else if (errorsData.first_name?.[0]) setError('first_name', { message: errorsData.first_name[0] })
        else if (errorsData.last_name?.[0]) setError('last_name', { message: errorsData.last_name[0] })
        else if (errorsData.phone_national_number?.[0]) setError('phone_number', { message: errorsData.phone_national_number[0] })
        else if (msg) setError('email', { message: msg })
      } else if (msg) setError('email', { message: msg })
      else setError('email', { message: formatMessage({ id: 'auth.errorGeneric' }) })
    },
  })

  const { mutateAsync: registerByGoogle, isPending: googleRegisterPending } = useMutation({
    mutationFn: (payload: Parameters<typeof authService.registerWithGoogle>[0]) =>
      authService.registerWithGoogle(payload),
    onSuccess: (data, variables) => {
      const tenant = data.user?.tenants?.[0]?.tenant ?? null
      dispatch(setAuth({ token: data.token, tenant }))
      const code = variables.phone_country_code ?? getBrowserDialCode()
      dispatch(
        setRegistrationData({
          firstName: variables.first_name ?? '',
          lastName: variables.last_name ?? '',
          email: variables.email ?? '',
          phone: variables.phone_national_number ? `${code}${variables.phone_national_number}` : '',
          phoneCode: code,
        })
      )
      if (variables.email) localStorage.setItem('email', variables.email)
      dispatch(resetGoogleData())
      navigate('/register/business')
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { errors?: Record<string, string[]>; error?: string; message?: string } } }
      const errorsData = e?.response?.data?.errors
      const msg = e?.response?.data?.error ?? e?.response?.data?.message
      if (errorsData) {
        if (errorsData.email?.[0]) setError('email', { message: errorsData.email[0] })
        else if (errorsData.first_name?.[0]) setError('first_name', { message: errorsData.first_name[0] })
        else if (errorsData.last_name?.[0]) setError('last_name', { message: errorsData.last_name[0] })
        else if (errorsData.phone_national_number?.[0]) setError('phone_number', { message: errorsData.phone_national_number[0] })
        else if (msg) setError('email', { message: msg })
      } else if (msg) setError('email', { message: msg })
      else setError('email', { message: formatMessage({ id: 'auth.errorGeneric' }) })
    },
  })

  const isPending = signUpPending || googleRegisterPending

  const onSubmit = (data: SignInInputs & { phone_code?: string; phone_number?: string }) => {
    if (googleData?.email && googleData?.google_id) {
      registerByGoogle({
        first_name: googleData.first_name ?? data.first_name ?? '',
        last_name: googleData.last_name ?? data.last_name ?? '',
        email: googleData.email,
        google_id: googleData.google_id!,
        phone_country_code: data.phone_code ?? getBrowserDialCode(),
        phone_national_number: data.phone_number ?? '',
      })
      return
    }
    signUp({
      first_name: data.first_name!,
      last_name: data.last_name!,
      phone_country_code: data.phone_code ?? getBrowserDialCode(),
      phone_national_number: data.phone_number ?? '',
      email: data.email!,
    })
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={1} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register" onClick={() => dispatch(resetGoogleData())} />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.createNewAccount' })}
        </h2>
      </div>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Controller
                name="first_name"
                control={control}
                rules={{ required: formatMessage({ id: 'auth.firstNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    id="first_name"
                    label={formatMessage({ id: 'auth.firstName' })}
                    placeholder={formatMessage({ id: 'auth.firstName' })}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('first_name')}
                    error={!!errors.first_name}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="first_name" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>
            <div>
              <Controller
                name="last_name"
                control={control}
                rules={{ required: formatMessage({ id: 'auth.lastNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    id="last_name"
                    label={formatMessage({ id: 'auth.lastName' })}
                    placeholder={formatMessage({ id: 'auth.lastName' })}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('last_name')}
                    error={!!errors.last_name}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="last_name" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>
          </div>

          <div>
            <Controller
              name="phone_code"
              control={control}
              render={({ field: codeField }) => (
                <Controller
                  name="phone_number"
                  control={control}
                  rules={{ required: formatMessage({ id: 'auth.mobileNumberRequired' }) }}
                  render={({ field: numberField }) => (
                    <PhoneInput
                      label={formatMessage({ id: 'auth.mobileNumber' })}
                      countryCode={codeField.value || getBrowserDialCode()}
                      onCountryCodeChange={codeField.onChange}
                      phoneNumber={numberField.value ?? ''}
                      onPhoneNumberChange={numberField.onChange}
                      numberPlaceholder={formatMessage({ id: 'auth.mobileNumber' })}
                      onNumberFocus={() => clearErrors('phone_number')}
                      error={!!errors.phone_number}
                    />
                  )}
                />
              )}
            />
            <ErrorMessage errors={errors} name="phone_number" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div>
            <Controller
              name="email"
              control={control}
              rules={{
                required: formatMessage({ id: 'auth.emailRequired' }),
                pattern: { value: emailRegex, message: formatMessage({ id: 'auth.invalidEmail' }) },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="email"
                  label={formatMessage({ id: 'auth.emailPlaceholder' })}
                  placeholder={formatMessage({ id: 'auth.emailPlaceholder' })}
                  type="email"
                  value={field.value}
                  disabled={!!googleData?.email}
                  change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                  focus={() => clearErrors('email')}
                  error={!!errors.email}
                />
              )}
            />
            <ErrorMessage errors={errors} name="email" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <SyncfusionButton
            type="submit"
            variant="primary"
            style={{ minWidth: 120 }}
            disabled={!isValid || isPending}
          >
            {isPending ? formatMessage({ id: 'auth.sendingCode' }) : formatMessage({ id: 'auth.continue' })}
          </SyncfusionButton>
        </form>
      </FormProvider>

      <p className="text-xs text-gray-500">
        <FormattedMessage
          id="auth.termsByContinuing"
          values={{
            terms: (chunks) => (
              <Link to="/terms" className="text-[#0000ee] hover:underline">
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link to="/privacy" className="text-[#0000ee] hover:underline">
                {chunks}
              </Link>
            ),
          }}
        />
      </p>

      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.alreadyHaveAccount' })}{' '}
        <Link to="/login" className="text-[#0000ee] hover:underline">
          {formatMessage({ id: 'auth.logInHere' })}
        </Link>
      </p>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.needHelp' })}{' '}
        <a href="#" className="text-[#0000ee] hover:underline">
          {formatMessage({ id: 'auth.contactUs' })}
        </a>
      </p>
    </div>
  )
}
