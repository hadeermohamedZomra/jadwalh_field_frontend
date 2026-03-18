'use client'

import { useForm, FormProvider, Controller } from 'react-hook-form'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useMutation } from '@tanstack/react-query'
import { ErrorMessage } from '@hookform/error-message'
import { toast } from 'react-toastify'
import { SyncfusionButton, SyncfusionOtpInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { authService } from '@/app/services/auth-service'
import { useEffect, useState } from 'react'

interface OtpForm {
  otp: string
}

export default function VerifyEmailPage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) || 'en'
  const t = useTranslations('auth')
  const homePath = `/${locale}`
  const loginPath = `/${locale}/login`

  const [email, setEmail] = useState('')

  useEffect(() => {
    const stored =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('login_email')
        : null
    if (stored) setEmail(stored)
  }, [])

  const methods = useForm<OtpForm>({
    mode: 'onSubmit',
    defaultValues: { otp: '' },
  })
  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
  } = methods

  const verifyOtp = useMutation({
    mutationFn: authService.verifyOtp,
    onSuccess: () => {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('login_email')
      }
      router.push(homePath)
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: {
          data?: {
            errors?: { otp?: string[]; code?: string[] }
            error?: string
          }
        }
      }
      const errs = e?.response?.data?.errors
      const msg =
        errs?.otp?.[0] ??
        errs?.code?.[0] ??
        e?.response?.data?.error ??
        t('errorGeneric')
      setError('otp', { message: msg })
    },
  })

  const resendOtp = useMutation({
    mutationFn: (email: string) => authService.signIn('resend', { email }),
    onSuccess: () => {
      toast.success(t('resendCodeCompleted'))
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: { data?: { errors?: { email?: string[] } } }
      }
      setError('otp', {
        message:
          e?.response?.data?.errors?.email?.[0] ?? t('errorGeneric'),
      })
    },
  })

  const onSubmit = (data: OtpForm) => {
    if (email) verifyOtp.mutate({ email, otp: data.otp })
  }

  if (!email) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-md mx-auto text-center px-4 py-8 text-gray-600">
        <p>{t('noEmailFound')}</p>
        <Link
          href={loginPath}
          className="text-black font-medium hover:underline"
        >
          {t('goBack')}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-md mx-auto text-start px-4 py-8">
      <div className="flex items-center gap-3">
        <Link
          href={loginPath}
          className="text-gray-600 hover:text-gray-900"
          aria-label={t('goBack')}
        >
          ← {t('goBack')}
        </Link>
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {t('confirmEmailTitle')}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {t('enterOTPText', { email })}
      </p>
      <p className="text-sm text-gray-600">
        {t('resendCodeText')}{' '}
        <SyncfusionButton
          type="button"
          variant="outline"
          style={{ width: 'auto', minWidth: 'unset', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          className="inline-flex !rounded-md !px-2 !py-1 text-sm font-medium"
          onClick={() => {
            clearErrors('otp')
            resendOtp.mutate(email)
          }}
          disabled={resendOtp.isPending}
        >
          {resendOtp.isPending && (
            <span
              className="inline-block w-3 h-3 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
              aria-hidden
            />
          )}
          {resendOtp.isPending ? t('sendingCode') : t('resendCodeLink')}
        </SyncfusionButton>
      </p>

      <FormProvider {...methods}>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          data-auth-form
        >
          <div className="w-full">
            <Controller
              name="otp"
              control={control}
              rules={{
                required: t('otpRequired'),
                pattern: {
                  value: /^\d{3}$/,
                  message: t('otpInvalid'),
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
                  aria-label={t('enterOTPText', { email: '' })}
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
            fullWidth
            className="!rounded-lg !py-3 font-medium"
            style={{ minWidth: 140 }}
            disabled={verifyOtp.isPending}
            data-testid="verify-otp-submit"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {verifyOtp.isPending && (
                <span
                  className="inline-block w-3.5 h-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
                  aria-hidden
                />
              )}
              {verifyOtp.isPending ? t('verifying') : t('verifyAndContinue')}
            </span>
          </SyncfusionButton>
        </form>
      </FormProvider>

      <p className="text-sm text-gray-600">
        {t('changeEmail')}{' '}
        <Link
          href={loginPath}
          className="text-black font-medium hover:underline"
        >
          {t('changeEmailLink')}
        </Link>
      </p>
    </div>
  )
}
