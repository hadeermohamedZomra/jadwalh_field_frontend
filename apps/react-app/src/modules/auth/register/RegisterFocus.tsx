import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { SyncfusionButton, FieldErrorMessage } from '@jadwalh-field/ui'
import { authService } from '../../../services/auth-service'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const FOCUS_OPTIONS = ['professional_quotes', 'scheduling_efficiently', 'more_job_requests', 'something_else'] as const

export function RegisterFocus() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const [selected, setSelected] = useState<string[]>(registration.focusAreas ?? [])
  const [error, setError] = useState('')

  const toggle = (key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
    setError('')
  }

  const handleSubmit = () => {
    if (selected.length === 0) {
      setError(formatMessage({ id: 'auth.pleaseChooseOption' }))
      return
    }
    dispatch(setRegistrationData({ focusAreas: selected }))
    // TODO: replace with real API when endpoints are ready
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

      <div className="flex flex-col gap-2">
        {FOCUS_OPTIONS.map((key) => (
          <label
            key={key}
            className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer ${
              selected.includes(key) ? 'border-[#060606] bg-gray-100' : 'border-gray-200'
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(key)}
              onChange={() => toggle(key)}
              className="rounded text-[#060606]"
            />
            <span className="text-sm">{formatMessage({ id: `auth.focus.${key}` })}</span>
          </label>
        ))}
      </div>
      {error && <FieldErrorMessage message={error} className="mt-1" />}

      <SyncfusionButton
        variant="primary"
        onClick={handleSubmit}
        disabled={selected.length === 0}
      >
        {formatMessage({ id: 'auth.continue' })}
      </SyncfusionButton>
    </div>
  )
}
