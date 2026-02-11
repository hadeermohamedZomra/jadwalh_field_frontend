import React from 'react'
import { useIntl } from 'react-intl'
import { FiCheckCircle, FiXCircle } from 'react-icons/fi'
import type { CompanyFormData, FormErrors } from '../types'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { ErrorMessage } from '@hookform/error-message'
import { SyncfusionButton, SyncfusionInput, SyncfusionSelect, FieldErrorMessage, PhoneInput } from '@jadwalh-field/ui'



const countryCodes = [
  { value: '+1', text: '+1 (US/CA)' },
  { value: '+44', text: '+44 (UK)' },
  { value: '+966', text: '+966 (SA)' },
  { value: '+971', text: '+971 (UAE)' },
  { value: '+20', text: '+20 (EG)' },
  { value: '+33', text: '+33 (FR)' },
  { value: '+49', text: '+49 (DE)' },
  { value: '+81', text: '+81 (JP)' },
]

interface CompanyDetailsTabProps {
  formData: CompanyFormData
  errors: FormErrors
  shortAddressValid: boolean | null
  isCheckingAddress: boolean
  onInputChange: (field: keyof CompanyFormData, value: string) => void
  onCheckAddress: () => void
  onShortAddressChange?: () => void
}

export function CompanyDetailsTab({
  formData,
  errors,
  shortAddressValid,
  isCheckingAddress,
  onInputChange,
  onCheckAddress,
  onShortAddressChange,
}: CompanyDetailsTabProps) {
  const { formatMessage } = useIntl()


  const methods = useForm<CompanyFormData>({
    defaultValues: {
      company_name: '',
      cr_number: '',
      tax_id: '',
      phone_code: '+1',
      phone_number: '',
      email: '',
      address_title: '',
      street1: '',
      city: '',
      province: '',
      short_address: '',
    },
  })
  const { control, handleSubmit, formState: { errors: formErrors }, setValue, clearErrors } = methods


  const onSubmit = (data: CompanyFormData) => {
    console.log(data)
  }

  return (
    <div className="w-[630px] bg-white max-w-[630px] rounded-lg border-[0.5px] border-[#3C3C434A]">
      {/* Profile Picture and Title */}
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className={`text-lg font-medium text-[#111827] py-[12px]`}>
          {formatMessage({ id: 'settings.companyDetails' })}
        </h2>
      </div>

      {/* Company Details Form */}
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="p-4 flex flex-col gap-5">
            {/* Company Name */}
            <div>
              <Controller
                name="company_name"
                control={control}
                rules={{ required: formatMessage({ id: 'settings.companyNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={''}
                    label={formatMessage({ id: 'settings.companyName' })}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('company_name')}
                    error={!!errors.company_name}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="company_name" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>

            {/* CR Number */}
            <div>

              <Controller
                name="cr_number"
                control={control}
                rules={{ required: formatMessage({ id: 'settings.companyNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={''}
                    label={formatMessage({ id: 'settings.crNumber' })}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('cr_number')}
                    error={!!errors.cr_number}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="cr_number" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>



            {/* Tax ID */}
            <div>
              <Controller
                name="tax_id"
                control={control}
                rules={{ required: formatMessage({ id: 'settings.companyNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={''}
                    label={formatMessage({ id: 'settings.taxId' })}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('tax_id')}
                    error={!!errors.tax_id}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="tax_id" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>

            {/* Phone Number */}
            <div>
              <Controller
                name="phone_code"
                control={control}
                render={({ field: codeField }) => (
                  <Controller
                    name="phone_number"
                    control={control}
                    rules={{ required: formatMessage({ id: 'auth.mobileNumberRequired' }) }}
                    render={({ field: numberField }) => (
                      <PhoneInput
                        label={formatMessage({ id: 'settings.phoneNumber' })}
                        countryCode={codeField.value ?? '+20'}
                        onCountryCodeChange={codeField.onChange}
                        phoneNumber={numberField.value ?? ''}
                        onPhoneNumberChange={numberField.onChange}
                        numberPlaceholder={formatMessage({ id: 'settings.phoneNumber' })}
                        onNumberFocus={() => clearErrors('phone_number')}
                        error={!!errors.phone_number}
                      />
                    )}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="phone_number" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>


            {/* Email Address */}
            <div>
              <Controller
                name="email"
                control={control}
                rules={{ required: formatMessage({ id: 'settings.companyNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    type="email"
                    label={formatMessage({ id: 'settings.email' })}
                    placeholder={''}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('email')}
                    error={!!errors.email}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="email" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>

            {/* Address Section */}
            <div>
              <Controller
                name="address_title"
                control={control}
                rules={{ required: formatMessage({ id: 'settings.companyNameRequired' }) }}
                render={({ field }) => (
                  <SyncfusionInput
                    label={formatMessage({ id: 'settings.addressTitle' })}
                    placeholder={''}
                    value={field.value}
                    change={(e: { value?: string }) => field.onChange((e as { value?: string })?.value ?? '')}
                    focus={() => clearErrors('address_title')}
                    error={!!errors.address_title}
                  />
                )}
              />
              <ErrorMessage errors={errors} name="address_title" render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />} />
            </div>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
