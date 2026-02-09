import { useEffect, useState } from 'react'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch } from 'react-redux'
import { SyncfusionButton, SyncfusionSelect } from '@jadwalh-field/ui'
import { setRegistrationData } from '../../../store/registration.slice'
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

export function RegisterReferral() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const [showSuccess, setShowSuccess] = useState(false)

  const methods = useForm<FormData>({
    mode: 'onChange',
    defaultValues: { referral_source: '' },
  })
  const { control, handleSubmit, formState: { isValid } } = methods

  const onSubmit = (data: FormData) => {
    dispatch(setRegistrationData({ referralSource: data.referral_source || 'other' }))
    // TODO: replace with real API when endpoints are ready
    setShowSuccess(true)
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
            disabled={!isValid}
          >
            {formatMessage({ id: 'auth.finish' })}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
