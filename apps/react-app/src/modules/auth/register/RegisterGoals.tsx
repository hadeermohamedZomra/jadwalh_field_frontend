import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const GOAL_OPTIONS = ['professional_look', 'in_control', 'win_more_jobs', 'exploring'] as const

export function RegisterGoals() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const firstName = registration.firstName || formatMessage({ id: 'auth.firstName' })

  // TODO: replace with real API when endpoints are ready
  const handleSelect = (key: string) => {
    dispatch(setRegistrationData({ primaryGoal: key }))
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
        {GOAL_OPTIONS.map((key) => {
          const isSelected = registration.primaryGoal === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelect(key)}
              className={`text-start p-4 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-[#060606] bg-gray-100 ring-1 ring-[#060606]'
                  : 'border-gray-200 hover:border-[#060606] hover:bg-gray-100'
              }`}
            >
              {formatMessage({ id: `auth.goal.${key}` })}
            </button>
          )
        })}
      </div>
    </div>
  )
}
