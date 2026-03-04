import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { SyncfusionButton, SyncfusionPillCheckbox, FieldErrorMessage } from '@jadwalh-field/ui'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { getEnumsData } from '../../../store/enums.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'
import { RegistrationCancelButton } from './RegistrationCancelButton'

/** Fallback when on_boarding_focus_area_enum is not yet loaded */
const FALLBACK_FOCUS_OPTIONS = [
  { value: 'professional_quotes', label: 'Professional quotes' },
  { value: 'scheduling_efficiently', label: 'Scheduling efficiently' },
  { value: 'more_job_requests', label: 'More job requests' },
  { value: 'something_else', label: 'Something else' },
]

export function RegisterFocus() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const enumsData = useSelector(getEnumsData)
  const [selected, setSelected] = useState<string[]>(registration.focusAreas ?? [])
  const [error, setError] = useState('')

  useEffect(() => {
    dispatch(setRegistrationData({ currentStep: 7 }))
  }, [dispatch])

  const onboardingFocusAreaEnum = enumsData?.enums?.on_boarding_focus_area_enum
  const focusOptions = (onboardingFocusAreaEnum?.length ? onboardingFocusAreaEnum : FALLBACK_FOCUS_OPTIONS).map(
    (item: { value: string; label: string }) => ({ value: item.value, label: item.label }),
  )

  const handleSubmit = () => {
    if (selected.length === 0) {
      setError(formatMessage({ id: 'auth.pleaseChooseOption' }))
      return
    }
    dispatch(setRegistrationData({ focusAreas: selected }))
    navigate('/register/referral')
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={6} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/goals" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.focusTitle' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.focusSubtitle' })}
      </p>

      <SyncfusionPillCheckbox
        value={selected}
        options={focusOptions}
        change={(next) => {
          setSelected(next)
          setError('')
        }}
      />
      {error && <FieldErrorMessage message={error} className="mt-1" />}

      <div className="flex flex-wrap items-center gap-3">
        <SyncfusionButton
          variant="primary"
          onClick={handleSubmit}
          disabled={selected.length === 0}
        >
          {formatMessage({ id: 'auth.continue' })}
        </SyncfusionButton>
        <RegistrationCancelButton />
      </div>
    </div>
  )
}
