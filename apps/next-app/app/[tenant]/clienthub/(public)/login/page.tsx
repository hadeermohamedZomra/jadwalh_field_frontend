'use client'

import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { ErrorMessage } from '@hookform/error-message'
import { useTranslation } from 'react-i18next'
import { SyncfusionButton, SyncfusionInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { clientAuthService } from '@/app/services/client-auth-service'
import { useTenant } from '@/app/hooks/useTenant'
import { CLIENT_HUB_EMAIL_KEY } from '@/app/utils/tenant-routes'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface LoginForm {
  email: string
}

export default function LoginPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { tenant, path } = useTenant()

  const methods = useForm<LoginForm>({
    mode: 'onChange',
    defaultValues: { email: '' },
  })
  const {
    control,
    handleSubmit,
    formState: { errors },
    clearErrors,
    setError,
  } = methods

  const { mutateAsync: sendOtp, isPending } = useMutation({
    mutationFn: (email: string) => clientAuthService.sendOtp(tenant, email),
    onSuccess: (_, email) => {
      const normalizedEmail = email.trim()
      if (normalizedEmail) localStorage.setItem(CLIENT_HUB_EMAIL_KEY, normalizedEmail)
      router.push(
        `${path('/clienthub/login/verify')}?email=${encodeURIComponent(normalizedEmail)}`
      )
    },
    onError: () => {
      setError('email', { message: t('auth.emailNotRecognized') })
    },
  })

  const onSubmit = (data: LoginForm) => {
    if (data.email) sendOtp(data.email)
  }

  return (
    <div className="flex w-full flex-col gap-6 text-start">
      <div>
        <h2 className="text-2xl font-bold text-[#1B4332]">{t('auth.loginTitle')}</h2>
        <p className="mt-2 text-sm text-gray-600">{t('auth.loginDescription')}</p>
      </div>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <ErrorMessage
              errors={errors}
              name="email"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mb-2" />
              )}
            />
            <Controller
              name="email"
              control={control}
              rules={{
                required: t('auth.emailRequired'),
                pattern: {
                  value: emailRegex,
                  message: t('auth.invalidEmail'),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="client-login-email"
                  label={t('auth.emailPlaceholder')}
                  placeholder={t('auth.emailPlaceholder')}
                  type="text"
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? '')
                  }
                  focus={() => clearErrors('email')}
                  error={!!errors.email}
                />
              )}
            />
          </div>

          <div className="flex justify-end">
            <SyncfusionButton
              type="submit"
              variant="primary"
              style={{ minWidth: 120 }}
              disabled={isPending}
              data-testid="client-login-submit"
            >
              {isPending ? t('auth.sendingCode') : t('auth.continue')}
            </SyncfusionButton>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
