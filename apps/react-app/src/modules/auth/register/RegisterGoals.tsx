import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { getEnumsData } from '../../../store/enums.slice'
import { selectAuthUser } from '../../../store/auth.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'
import { RegistrationCancelButton } from './RegistrationCancelButton'

/** Fallback when on_boarding_goal_enum is not yet loaded */
const FALLBACK_GOAL_OPTIONS = [
  { value: 'professional_look', label: 'Professional look' },
  { value: 'in_control', label: 'Stay in control' },
  { value: 'win_more_jobs', label: 'Win more jobs' },
  { value: 'exploring', label: 'Just exploring' },
]

export function RegisterGoals() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const enumsData = useSelector(getEnumsData)
  const profile = useSelector(selectAuthUser)
  const firstName = (profile?.first_name ?? registration.firstName) || formatMessage({ id: 'auth.firstName' })

  const onboardingGoalEnum = enumsData?.enums?.on_boarding_goal_enum
  const goalOptions = (onboardingGoalEnum?.length ? onboardingGoalEnum : FALLBACK_GOAL_OPTIONS).map(
    (item: { value: string; label: string }) => ({ value: item.value, label: item.label }),
  )

  useEffect(() => {
    dispatch(setRegistrationData({ currentStep: 6 }))
  }, [dispatch])

  const handleSelect = (value: string) => {
    dispatch(setRegistrationData({ primaryGoal: value }))
    navigate('/register/focus')
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={5} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/company-size" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.goalsTitle' }, { name: firstName })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.goalsDescription' })}
      </p>
      <p className="text-sm text-gray-500">
        {formatMessage({ id: 'auth.selectOptionToContinue' })}
      </p>

      <div className="flex flex-col gap-2">
        {goalOptions.map((option) => {
          const isSelected = registration.primaryGoal === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              className={`text-start p-4 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-[#060606] bg-gray-100 ring-1 ring-[#060606]'
                  : 'border-gray-200 hover:border-[#060606] hover:bg-gray-100'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <RegistrationCancelButton />
      </div>
    </div>
  )
}
