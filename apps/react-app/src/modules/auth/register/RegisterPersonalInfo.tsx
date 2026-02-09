import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl, FormattedMessage } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { ErrorMessage } from '@hookform/error-message'
import { Link } from 'react-router-dom'
import { SyncfusionButton, SyncfusionInput, PhoneInput, FieldErrorMessage } from '@jadwalh-field/ui'
import type { SignInInputs } from '../../../services/types'
import { getGoogleData } from '../../../store/googleData.slice'
import { setRegistrationData } from '../../../store/registration.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterPersonalInfo() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const googleData = useSelector(getGoogleData)

  const methods = useForm<SignInInputs & { phone_code?: string; phone_number?: string }>({
    mode: 'onChange',
    defaultValues: {
      first_name: googleData?.first_name ?? '',
      last_name: googleData?.last_name ?? '',
      email: googleData?.email ?? '',
      phone_code: '+20',
      phone_number: '',
    },
  })
  const { control, handleSubmit, formState: { errors, isValid }, clearErrors } = methods

  const onSubmit = (data: SignInInputs & { phone_code?: string; phone_number?: string }) => {
    const payload = {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone_number ? `${data.phone_code || '+20'}${data.phone_number}` : undefined,
    }
    dispatch(setRegistrationData({
      firstName: payload.first_name ?? '',
      lastName: payload.last_name ?? '',
      email: payload.email ?? '',
      phone: payload.phone ?? '',
      phoneCode: data.phone_code ?? '+20',
    }))
    if (data.email) localStorage.setItem('email', data.email)

    // TODO: replace with real API when endpoints are ready
    if (googleData?.email && googleData?.google_id) {
      navigate('/register/business')
    } else {
      navigate('/register/verify-email')
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={1} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register" />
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
                      countryCode={codeField.value ?? '+20'}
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
            disabled={!isValid}
          >
            {formatMessage({ id: 'auth.continue' })}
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
