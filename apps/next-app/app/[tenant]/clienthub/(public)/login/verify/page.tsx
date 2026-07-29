'use client'

import { useEffect, useState } from 'react'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { useDispatch } from 'react-redux'
import { ErrorMessage } from '@hookform/error-message'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { SyncfusionButton, SyncfusionOtpInput, FieldErrorMessage } from '@jadwalh-field/ui'
import { clientAuthService } from '@/app/services/client-auth-service'
import { setAuth } from '@/app/store/auth.slice'
import { useTenant } from '@/app/hooks/useTenant'
import { CLIENT_HUB_EMAIL_KEY } from '@/app/utils/tenant-routes'

interface VerifyForm {
  code: string
}

export default function VerifyLoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const dispatch = useDispatch()
  const { t } = useTranslation()
  const { tenant, path } = useTenant()
  const [email, setEmail] = useState('')

  useEffect(() => {
    const emailFromQuery = searchParams.get('email')?.trim() ?? ''
    if (emailFromQuery) {
      setEmail(emailFromQuery)
      localStorage.setItem(CLIENT_HUB_EMAIL_KEY, emailFromQuery)
      return
    }

    const stored = localStorage.getItem(CLIENT_HUB_EMAIL_KEY)
    if (stored) setEmail(stored.trim())
  }, [searchParams])

  const methods = useForm<VerifyForm>({
    mode: 'onSubmit',
    defaultValues: { code: '' },
  })
  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
  } = methods

  const { mutateAsync: verify, isPending } = useMutation({
    mutationFn: (code: string) =>
      clientAuthService.verifyOtp(tenant, { email, code }),
    onSuccess: (data) => {
      dispatch(setAuth({ token: data.token, tenant }))
      router.replace(path('/clienthub/requests'))
    },
    onError: () => {
      setError('code', { message: t('auth.incorrectCode') })
    },
  })

  const { mutateAsync: resend, isPending: resendPending } = useMutation({
    mutationFn: () => clientAuthService.resendOtp(tenant, email),
    onSuccess: () => {
      toast.success(t('auth.resendCodeCompleted'))
    },
    onError: () => {
      setError('code', { message: t('auth.errorGeneric') })
    },
  })

  const onSubmit = (data: VerifyForm) => {
    verify(data.code)
  }

  if (!email) {
    return (
      <div className="text-center text-gray-600">
        {t('auth.noEmailFound')}{' '}
        <button
          type="button"
          className="font-medium text-[#1B4332] hover:underline"
          onClick={() => router.push(path('/clienthub/login'))}
        >
          {t('auth.goBack')}
        </button>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-6 text-start">
      <div>
        <h2 className="text-2xl font-bold text-[#1B4332]">{t('auth.checkEmailTitle')}</h2>
        <p className="mt-2 text-sm text-gray-600">
          {t('auth.enterOTPText', { email })}
        </p>
      </div>

      <p className="text-sm text-gray-600">
        {t('auth.resendCodeText')}{' '}
        <button
          type="button"
          className="inline-flex items-center gap-1.5 font-medium text-[#1B4332] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => {
            clearErrors('code')
            resend()
          }}
          disabled={resendPending}
        >
          {resendPending ? t('auth.sendingCode') : t('auth.resendEmailLink')}
        </button>
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <ErrorMessage
              errors={errors}
              name="code"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mb-2" role="alert" />
              )}
            />
            <Controller
              name="code"
              control={control}
              rules={{
                required: t('auth.otpRequired'),
                pattern: {
                  value: /^\d{3}$/,
                  message: t('auth.otpInvalid'),
                },
              }}
              render={({ field }) => (
                <SyncfusionOtpInput
                  length={3}
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v)
                    clearErrors('code')
                  }}
                  onFocus={() => clearErrors('code')}
                  placeholder="_"
                  error={!!errors.code}
                  aria-label={t('auth.enterOTPText', { email: '' })}
                  className="w-full"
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
              data-testid="client-verify-submit"
            >
              {isPending ? t('auth.verifying') : t('auth.continue')}
            </SyncfusionButton>
          </div>
        </form>
      </FormProvider>

      <p className="text-sm text-gray-600">
        {t('auth.changeEmail')}{' '}
        <button
          type="button"
          className="font-medium text-[#1B4332] hover:underline"
          onClick={() => router.push(path('/clienthub/login'))}
        >
          {t('auth.changeEmailLink')}
        </button>
      </p>
    </div>
  )
}
