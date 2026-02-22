import { useIntl } from 'react-intl'
import { Controller, useFormContext } from 'react-hook-form'
import { ErrorMessage } from '@hookform/error-message'
import {
  FieldErrorMessage,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
} from '@jadwalh-field/ui'
import { FORM_REGEX_VALIDATORS } from '@/constants/FormConstants'
import {
  CLIENT_TITLE_OPTIONS,
  type ClientFormData,
  type ClientTitle,
} from '../../../types'
import {
  MAX_COMPANY_NAME_LENGTH,
  MAX_NAME_LENGTH,
  maxLengthChangeHandler,
  syncfusionChangeHandler,
} from '../utils/form'

export function PrimaryContactSection() {
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'
  const {
    control,
    clearErrors,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<ClientFormData>()

  const isCompanyAccount = watch('is_company_account')

  return (
    <>
      <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg text-[#111827] py-3">
          {formatMessage({ id: 'addClient.primaryContactDetails' })}
        </h2>
      </div>

      <div className="p-4 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row gap-2 w-full items-start">
          <div className="w-full md:w-[106px] md:min-w-[106px]">
            <Controller
              name="title"
              control={control}
              rules={{
                required: formatMessage({ id: 'addClient.validation.titleRequired' }),
              }}
              render={({ field }) => (
                <SyncfusionSelect
                  id="client-title"
                  dataSource={CLIENT_TITLE_OPTIONS.map((option) => ({
                    value: option.value,
                    text: formatMessage({ id: option.textKey }),
                  }))}
                  fields={{ text: 'text', value: 'value' }}
                  label={formatMessage({ id: 'addClient.titleLabel' })}
                  value={field.value}
                  change={(e: { value?: ClientTitle }) =>
                    field.onChange((e as { value?: ClientTitle })?.value ?? '')
                  }
                  error={!!errors.title}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="title"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <div className="w-full md:flex-1">
            <Controller
              name="first_name"
              control={control}
              rules={{
                required: formatMessage({ id: 'addClient.validation.firstNameRequired' }),
                pattern: {
                  value: FORM_REGEX_VALIDATORS.textOnly,
                  message: formatMessage({ id: 'addClient.validation.firstNameAlphaOnly' }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="client-first-name"
                  label={formatMessage({ id: 'addClient.firstName' })}
                  placeholder={formatMessage({ id: 'addClient.firstNamePlaceholder' })}
                  value={field.value}
                  change={maxLengthChangeHandler(field.onChange, MAX_NAME_LENGTH)}
                  focus={() => clearErrors('first_name')}
                  error={!!errors.first_name}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="first_name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <div className="w-full md:flex-1">
            <Controller
              name="last_name"
              control={control}
              rules={{
                required: formatMessage({ id: 'addClient.validation.lastNameRequired' }),
                pattern: {
                  value: FORM_REGEX_VALIDATORS.textOnly,
                  message: formatMessage({ id: 'addClient.validation.lastNameAlphaOnly' }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="client-last-name"
                  label={formatMessage({ id: 'addClient.lastName' })}
                  placeholder={formatMessage({ id: 'addClient.lastNamePlaceholder' })}
                  value={field.value}
                  change={maxLengthChangeHandler(field.onChange, MAX_NAME_LENGTH)}
                  focus={() => clearErrors('last_name')}
                  error={!!errors.last_name}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="last_name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>

        <div>
          <Controller
            name="company_name"
            control={control}
            rules={{
              validate: (value) =>
                !isCompanyAccount ||
                value.trim().length > 0 ||
                formatMessage({ id: 'addClient.validation.companyRequired' }),
            }}
            render={({ field }) => (
              <SyncfusionInput
                id="client-company-name"
                label={formatMessage({ id: 'addClient.companyName' })}
                placeholder={formatMessage({ id: 'addClient.companyNamePlaceholder' })}
                value={field.value}
                change={maxLengthChangeHandler(field.onChange, MAX_COMPANY_NAME_LENGTH)}
                focus={() => clearErrors('company_name')}
                error={!!errors.company_name}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="company_name"
            render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />}
          />
        </div>

        <SyncfusionCheckbox
          checked={isCompanyAccount}
          change={(checked) =>
            setValue('is_company_account', checked, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            })
          }
          label={formatMessage({ id: 'addClient.companyAccountToggle' })}
          enableRtl={isRTL}
        />
      </div>
    </>
  )
}
