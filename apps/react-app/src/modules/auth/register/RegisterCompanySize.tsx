import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, FieldErrorMessage } from '@jadwalh-field/ui'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const COMPANY_SIZE_OPTIONS = [
  'just_me',
  '2_3',
  '4_10',
  '11_19',
  '20_plus',
] as const

const YEARS_OPTIONS = [
  'less_than_1',
  '1_2',
  '3_5',
  '6_10',
  '10_plus',
] as const

interface FormData {
  company_size: string
  years_in_business: string
}

export function RegisterCompanySize() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)

  const methods = useForm<FormData>({
    defaultValues: {
      company_size: registration.companySize,
      years_in_business: registration.yearsInBusiness,
    },
  })
  const { control, handleSubmit, formState: { errors }, clearErrors } = methods

  const onSubmit = (data: FormData) => {
    dispatch(setRegistrationData({ companySize: data.company_size, yearsInBusiness: data.years_in_business }))
    // TODO: replace with real API when endpoints are ready
    navigate('/register/goals')
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={4} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/business" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.lawnCareAtGlance' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.lawnCareDescription' })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              {formatMessage({ id: 'auth.howManyPeople' })}
            </p>
            <Controller
              name="company_size"
              control={control}
              rules={{ required: formatMessage({ id: 'auth.companySizeRequired' }) }}
              render={({ field }) => (
                <div className="flex flex-col gap-2" onFocus={() => clearErrors('company_size')}>
                  {COMPANY_SIZE_OPTIONS.map((key) => (
                    <label
                      key={key}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${
                        field.value === key ? 'border-[#060606] bg-gray-100' : 'border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="company_size"
                        value={key}
                        checked={field.value === key}
                        onChange={() => field.onChange(key)}
                        className="text-[#060606]"
                      />
                      <span className="text-sm">{formatMessage({ id: `auth.companySize.${key}` })}</span>
                    </label>
                  ))}
                </div>
              )}
            />
            <ErrorMessage errors={errors} name="company_size" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              {formatMessage({ id: 'auth.howManyYears' })}
            </p>
            <Controller
              name="years_in_business"
              control={control}
              rules={{ required: formatMessage({ id: 'auth.yearsInBusinessRequired' }) }}
              render={({ field }) => (
                <div className="flex flex-col gap-2" onFocus={() => clearErrors('years_in_business')}>
                  {YEARS_OPTIONS.map((key) => (
                    <label
                      key={key}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${
                        field.value === key ? 'border-[#060606] bg-gray-100' : 'border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="years_in_business"
                        value={key}
                        checked={field.value === key}
                        onChange={() => field.onChange(key)}
                        className="text-[#060606]"
                      />
                      <span className="text-sm">{formatMessage({ id: `auth.yearsInBusiness.${key}` })}</span>
                    </label>
                  ))}
                </div>
              )}
            />
            <ErrorMessage errors={errors} name="years_in_business" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <SyncfusionButton
            type="submit"
            variant="primary"
            style={{ minWidth: 120 }}
          >
            {formatMessage({ id: 'auth.continue' })}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
