import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch } from 'react-redux'
import { useMutation } from '@tanstack/react-query'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, SyncfusionInput, PhoneInput, FieldErrorMessage, mapCountriesToPhoneOptions } from '@jadwalh-field/ui'
import { authService, useCountries } from '../../services/auth-service'
import { setAuth } from '../../store/auth.slice'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type AcceptInvitationFormValues = {
  first_name: string
  last_name: string
  email: string
  phone_code: string
  phone_number: string
}

export function AcceptInvitation() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const [searchParams] = useSearchParams()
  const { data: countriesList } = useCountries()
  const phoneCountryOptions = mapCountriesToPhoneOptions(countriesList ?? [])

  const tenant = searchParams.get('tenant') ?? ''
  const token = searchParams.get('token') ?? ''
  const email = searchParams.get('email') ?? ''
  const firstname = searchParams.get('firstname') ?? ''
  const phone_code = searchParams.get('phonecode') ?? '+20'
  const phone_number = searchParams.get('phonenumber') ?? ''
  const lastname = searchParams.get('lastname') ?? ''

  const methods = useForm<AcceptInvitationFormValues>({
    mode: 'onChange',
    defaultValues: {
      first_name: firstname,
      last_name: lastname,
      email,
      phone_code: phone_code,
      phone_number: phone_number,
    },
  })
  const { control, handleSubmit, formState: { errors }, clearErrors, setError } = methods

  const { mutateAsync: acceptInvitation, isPending } = useMutation({
    mutationFn: (payload: AcceptInvitationFormValues) =>
      authService.acceptInvitation(tenant, {
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone_country_code: payload.phone_code,
        phone_national_number: payload.phone_number,
        token,
      }),
    onSuccess: (data) => {
      const resolvedTenant = data.user?.tenants?.[0]?.tenant ?? tenant
      dispatch(setAuth({ token: data.token, tenant: resolvedTenant }))
      navigate('/')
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

  const onSubmit = (data: AcceptInvitationFormValues) => {
    acceptInvitation(data)
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <h2 className="text-xl font-semibold text-gray-900 min-w-0">
        {formatMessage({ id: 'auth.acceptInvitationTitle' })}
      </h2>

      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.acceptInvitationDescription' })}
      </p>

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
                      countryOptions={phoneCountryOptions}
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
                  id="text"
                  label={formatMessage({ id: 'auth.emailPlaceholder' })}
                  placeholder={formatMessage({ id: 'auth.emailPlaceholder' })}
                  type="text"
                  value={field.value}
                  disabled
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
            disabled={isPending}
          >
            {isPending ? formatMessage({ id: 'auth.acceptingInvitation' }) : formatMessage({ id: 'auth.acceptInvitation' })}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
