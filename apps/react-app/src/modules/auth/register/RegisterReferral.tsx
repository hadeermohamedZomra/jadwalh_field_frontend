import { useEffect, useState } from 'react'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { SyncfusionButton, SyncfusionSelect } from '@jadwalh-field/ui'
import { authService } from '../../../services/auth-service'
import type { BusinessProfilePayload } from '../../../services/types'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const REFERRAL_OPTIONS = [
  { value: 'social_networks', text: 'Social networks' },
  { value: 'google', text: 'Google' },
  { value: 'friend', text: 'Friend' },
]

interface FormData {
  referral_source: string
}

const REDIRECT_DELAY_MS = 5000

function registrationToPayload(registration: ReturnType<typeof getRegistration>): BusinessProfilePayload {
  return {
    first_name: registration.firstName,
    last_name: registration.lastName,
    phone: registration.phone,
    phone_code: registration.phoneCode,
    email: registration.email,
    company_name: registration.companyName,
    industry_id: registration.industryId,
    company_website: registration.companyWebsite || undefined,
    company_size: registration.companySize,
    years_in_business: registration.yearsInBusiness,
    primary_goal: registration.primaryGoal,
    focus_areas: registration.focusAreas,
    referral_source: registration.referralSource,
  }
}

export function RegisterReferral() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const [showSuccess, setShowSuccess] = useState(false)

  const methods = useForm<FormData>({
    mode: 'onChange',
    defaultValues: { referral_source: '' },
  })
  const { control, handleSubmit, formState: { isValid } } = methods

  const { mutateAsync: submitProfile, isPending } = useMutation({
    mutationFn: (payload: BusinessProfilePayload) => authService.submitBusinessProfile(payload),
    onSuccess: () => setShowSuccess(true),
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string; error?: string } } }
      const msg = e?.response?.data?.message ?? e?.response?.data?.error ?? formatMessage({ id: 'auth.errorGeneric' })
      toast.error(msg)
    },
  })

  const onSubmit = (data: FormData) => {
    const referralSource = data.referral_source || 'other'
    dispatch(setRegistrationData({ referralSource }))
    const payload = registrationToPayload({ ...registration, referralSource })
    submitProfile(payload)
  }

  useEffect(() => {
    if (!showSuccess) return
    const timer = setTimeout(() => navigate('/'), REDIRECT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [showSuccess, navigate])

  const options = REFERRAL_OPTIONS.map((o) => ({
    ...o,
    text: formatMessage({ id: `auth.referral.${o.value}` }, { defaultMessage: o.text }),
  }))

  if (showSuccess) {
    return (
      <div className="flex flex-col gap-6 w-full text-start">
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-gray-900">
            {formatMessage({ id: 'auth.registrationSuccessTitle' })}
          </h2>
          <p className="text-sm text-gray-600">
            {formatMessage({ id: 'auth.registrationSuccessMessage' })}
          </p>
          <p className="text-sm text-gray-500">
            {formatMessage({ id: 'auth.redirectingToDashboard' }, { seconds: REDIRECT_DELAY_MS / 1000 })}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={7} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/focus" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.referralTitle' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.referralDescription' })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Controller
            name="referral_source"
            control={control}
            rules={{ required: formatMessage({ id: 'auth.referralRequired' }) }}
            render={({ field }) => (
              <SyncfusionSelect
                dataSource={options}
                fields={{ text: 'text', value: 'value' }}
                value={field.value}
                change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                placeholder={formatMessage({ id: 'auth.howDidYouHear' })}
              />
            )}
          />

          <SyncfusionButton
            type="submit"
            variant="primary"
            style={{ minWidth: 120 }}
            disabled={!isValid || isPending}
          >
            {isPending ? formatMessage({ id: 'auth.sendingCode' }) : formatMessage({ id: 'auth.finish' })}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
