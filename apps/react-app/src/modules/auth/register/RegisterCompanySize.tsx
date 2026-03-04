import { useEffect } from 'react'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, SyncfusionPillRadio, FieldErrorMessage } from '@jadwalh-field/ui'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { getEnumsData } from '../../../store/enums.slice'
import { useIndustries } from '../../../services/auth-service'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'
import { RegistrationCancelButton } from './RegistrationCancelButton'

interface FormData {
  company_size: string
  years_in_business: string
}

export function RegisterCompanySize() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const enumsData = useSelector(getEnumsData)
  // We only have industry_id from the previous step (no full industry object). Look up display label by id from the industries list.
  const { data: industriesData } = useIndustries()
  const selectedIndustry =
    registration.industryId != null && industriesData?.length
      ? industriesData.find((i) => i.id === registration.industryId)
      : null
  const industryLabel = selectedIndustry?.label ?? selectedIndustry?.name ?? ''
  const stepTitle = industryLabel
    ? formatMessage({ id: 'auth.businessAtGlance' }, { industry: industryLabel })
    : formatMessage({ id: 'auth.businessAtGlanceGeneric' })

  const methods = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      company_size: registration.companySize,
      years_in_business: registration.yearsInBusiness,
    },
  })
  const { control, handleSubmit, formState: { errors, isValid }, clearErrors } = methods

  useEffect(() => {
    dispatch(setRegistrationData({ currentStep: 5 }))
  }, [dispatch])

  const employeeCountEnum = enumsData?.enums?.employee_count_enum
  const companySizeOptions = (employeeCountEnum ?? []).map(
    (item: { value: string; label: string }) => ({ value: item.value, label: item.label }),
  )
  const businessYearEnum = enumsData?.enums?.business_year_enum
  const yearsOptions = (businessYearEnum ?? []).map(
    (item: { value: string; label: string }) => ({ value: item.value, label: item.label }),
  )

  const onSubmit = (data: FormData) => {
    dispatch(setRegistrationData({ companySize: data.company_size, yearsInBusiness: data.years_in_business }))
    // TODO: replace with real API when endpoints are ready
    navigate('/register/goals')
  }

  return (
    <div className="flex flex-col gap-6 w-full min-w-0 text-start">
      <RegisterStepper currentStep={4} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/business" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {stepTitle}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.companySizeDescription' })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 min-w-0 w-full">
          <div className="min-w-0 w-full">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {formatMessage({ id: 'auth.howManyPeople' })}
            </p>
            <Controller
              name="company_size"
              control={control}
              rules={{ required: formatMessage({ id: 'auth.companySizeRequired' }) }}
              render={({ field }) => (
                <SyncfusionPillRadio
                  name="company_size"
                  value={field.value}
                  options={companySizeOptions}
                  change={field.onChange}
                  onFocus={() => clearErrors('company_size')}
                  className="syncfusion-pill-radio-single-line"
                />
              )}
            />
            <ErrorMessage errors={errors} name="company_size" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div className="min-w-0 w-full">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {formatMessage({ id: 'auth.howManyYears' })}
            </p>
            <Controller
              name="years_in_business"
              control={control}
              rules={{ required: formatMessage({ id: 'auth.yearsInBusinessRequired' }) }}
              render={({ field }) => (
                <SyncfusionPillRadio
                  name="years_in_business"
                  value={field.value}
                  options={yearsOptions}
                  change={field.onChange}
                  onFocus={() => clearErrors('years_in_business')}
                  className="syncfusion-pill-radio-single-line"
                />
              )}
            />
            <ErrorMessage errors={errors} name="years_in_business" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SyncfusionButton
              type="submit"
              variant="primary"
              style={{ minWidth: 120 }}
              disabled={!isValid}
            >
              {formatMessage({ id: 'auth.continue' })}
            </SyncfusionButton>
            <RegistrationCancelButton />
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
