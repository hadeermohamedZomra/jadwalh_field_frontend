import { useForm, FormProvider, Controller } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, SyncfusionInput, SyncfusionSelect, FieldErrorMessage } from '@jadwalh-field/ui'
import { useIndustries } from '../../../services/auth-service'
import { getRegistration, setRegistrationData } from '../../../store/registration.slice'
import { getEnumsData } from '../../../store/enums.slice'
import { RegisterStepper } from './RegisterStepper'
import { AuthBackButton } from '../AuthBackButton'

const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/

interface FormData {
  company_name: string
  industry_id: number | null
  company_website: string
}

export function RegisterBusinessInfo() {
  const navigate = useNavigate()
  const { formatMessage } = useIntl()
  const dispatch = useDispatch()
  const registration = useSelector(getRegistration)
  const enumsData = useSelector(getEnumsData)
  const { data: industriesList } = useIndustries()
  const industries = industriesList ?? []

  useEffect(() => {
    console.log('[RegisterBusinessInfo] enums from store:', enumsData?.enums)
  }, [enumsData?.enums])

  const methods = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      company_name: registration.companyName,
      industry_id: registration.industryId,
      company_website: registration.companyWebsite,
    },
  })
  const { control, handleSubmit, formState: { errors, isValid }, setValue, clearErrors } = methods

  const onSubmit = (data: FormData) => {
    if (data.industry_id == null) return
    dispatch(setRegistrationData({
      companyName: data.company_name,
      industryId: data.industry_id,
      companyWebsite: data.company_website,
    }))
    // TODO: replace with real API when endpoints are ready
    navigate('/register/company-size')
  }

  // Use API data as-is so labels (e.g. Arabic) display correctly; Syncfusion needs value + text field names
  const industryList = industries

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={3} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/verify-email" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: 'auth.tellUsAboutBusiness' })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: 'auth.businessDescription' })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <Controller
              name="company_name"
              control={control}
              rules={{ required: formatMessage({ id: 'requiredField' }) }}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({ id: 'auth.companyName' })}
                  value={field.value}
                  change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                  focus={() => clearErrors('company_name')}
                  error={!!errors.company_name}
                />
              )}
            />
            <ErrorMessage errors={errors} name="company_name" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div>
            <Controller
              name="industry_id"
              control={control}
              rules={{ required: formatMessage({ id: 'auth.industryRequired' }) }}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={industryList}
                  fields={{ text: 'name', value: 'id' }}
                  value={field.value ?? undefined}
                  change={(e: { value?: number }) => {
                    const v = (e as { value?: number })?.value
                    field.onChange(v ?? null)
                    setValue('industry_id', v ?? null)
                  }}
                  focus={() => clearErrors('industry_id')}
                  placeholder={formatMessage({ id: 'auth.searchByIndustry' })}
                  allowFiltering
                  error={!!errors.industry_id}
                />
              )}
            />
            <ErrorMessage errors={errors} name="industry_id" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <div>
            <Controller
              name="company_website"
              control={control}
              rules={{
                validate: (v) => !v || urlRegex.test(v) || formatMessage({ id: 'auth.companyWebsiteInvalid' }),
              }}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({ id: 'auth.companyWebsite' })}
                  value={field.value}
                  change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                  focus={() => clearErrors('company_website')}
                  error={!!errors.company_website}
                />
              )}
            />
            <ErrorMessage errors={errors} name="company_website" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
          </div>

          <SyncfusionButton
            type="submit"
            variant="primary"
            style={{ minWidth: 120 }}
            disabled={!isValid}
          >
            {formatMessage({ id: 'auth.continue' })}
          </SyncfusionButton>
        </form>
      </FormProvider>
    </div>
  )
}
