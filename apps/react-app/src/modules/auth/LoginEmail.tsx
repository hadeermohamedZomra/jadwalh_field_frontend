import { useForm, FormProvider } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { ErrorMessage } from '@hookform/error-message'
import type { SignInInputs } from '../../services/types'
import { SyncfusionButton, SyncfusionInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { AuthBackButton } from './AuthBackButton'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginEmail() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()

  const methods = useForm<SignInInputs>({
    mode: 'onChange',
    defaultValues: { email: '' },
  })
  const { control, handleSubmit, formState: { errors, isValid }, clearErrors } = methods

  const onSubmit = (data: SignInInputs) => {
    if (data.email) localStorage.setItem('email', data.email)
    // TODO: replace with real API when endpoints are ready
    navigate('/login/verify-email')
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <div className="flex items-center gap-3">
        <AuthBackButton to="/login" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.signIn' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.verifyEmailText' })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <Controller
              name="email"
              control={control}
              rules={{
                required: formatMessage({ id: 'auth.emailRequired' }),
                pattern: {
                  value: emailRegex,
                  message: formatMessage({ id: 'auth.invalidEmail' }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="login-email"
                  label={formatMessage({ id: 'auth.emailPlaceholder' })}
                  placeholder={formatMessage({ id: 'auth.emailPlaceholder' })}
                  type="email"
                  value={field.value}
                  change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                  focus={() => clearErrors('email')}
                  error={!!errors.email}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="email"
              render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />}
            />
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

      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.dontHaveAccount' })}{' '}
        <Link to="/register" className="text-[#060606] font-medium hover:underline">
          {formatMessage({ id: 'auth.registerHere' })}
        </Link>
      </p>
    </div>
  )
}
