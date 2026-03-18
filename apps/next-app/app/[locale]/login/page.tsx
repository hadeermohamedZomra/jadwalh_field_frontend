'use client'

import { useForm, FormProvider, Controller } from 'react-hook-form'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useMutation } from '@tanstack/react-query'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, SyncfusionInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { authService } from '@/app/services/auth-service'
import type { SignInInputs } from '@/app/services/types'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) || 'en'
  const t = useTranslations('auth')
  const verifyPath = `/${locale}/login/verify-email`

  const methods = useForm<SignInInputs>({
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

  const sendOtp = useMutation({
    mutationFn: (email: string) => authService.signIn('send', { email }),
    onSuccess: (_, email) => {
      if (typeof window !== 'undefined' && email) {
        sessionStorage.setItem('login_email', email)
      }
      router.push(verifyPath)
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: {
          data?: {
            errors?: { email?: string[] }
            error?: string
            message?: string
          }
        }
      }
      const msg =
        e?.response?.data?.errors?.email?.[0] ??
        e?.response?.data?.error ??
        e?.response?.data?.message ??
        t('errorGeneric')
      setError('email', { message: msg })
    },
  })

  const onSubmit = (data: SignInInputs) => {
    if (data.email) sendOtp.mutate(data.email)
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-md mx-auto text-start px-4 py-8">
      <div className="flex items-center gap-3">
        <Link
          href={`/${locale}`}
          className="text-gray-600 hover:text-gray-900 aria-label={t('goBack')}"
        >
          ← {t('goBack')}
        </Link>
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {t('signIn')}
        </h2>
      </div>
      <p className="text-sm text-gray-600">{t('verifyEmailText')}</p>

      <FormProvider {...methods}>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          data-auth-form
        >
          <div>
            <Controller
              name="email"
              control={control}
              rules={{
                required: t('emailRequired'),
                pattern: {
                  value: emailRegex,
                  message: t('invalidEmail'),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="login-email"
                  label={t('emailPlaceholder')}
                  placeholder={t('emailPlaceholder')}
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
            <ErrorMessage
              errors={errors}
              name="email"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <SyncfusionButton
            type="submit"
            variant="primary"
            fullWidth
            className="!rounded-lg !py-3 font-medium"
            style={{ minWidth: 140 }}
            disabled={sendOtp.isPending}
            data-testid="login-submit"
          >
            {sendOtp.isPending ? t('sendingCode') : t('continue')}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
