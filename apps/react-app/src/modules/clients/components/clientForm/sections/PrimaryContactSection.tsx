import type { ReactNode } from 'react'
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
import { useGetEnums } from '@/services/global-service'
import type { ClientFormData, ClientTitle } from '../../../types'
import {
  MAX_COMPANY_NAME_LENGTH,
  MAX_NAME_LENGTH,
  maxLengthChangeHandler,
  syncfusionChangeHandler,
} from '../utils/form'
import { ClientFormSectionHeader } from './ClientFormSectionHeader'
import { ClientLanguageSelect } from "../ClientLanguageSelect";
import { DEFAULT_CLIENT_LANGUAGE_KEY } from "../../../utils/clientLanguage";


interface PrimaryContactSectionProps {
  /** When true, hide the "Primary contact details" header (e.g. in modal). */
  hideHeader?: boolean;
  /** Rendered after primary fields inside the same card (e.g. Communication, Additional contacts). */
  children?: ReactNode;
}

export function PrimaryContactSection({
  hideHeader = false,
  children,
}: PrimaryContactSectionProps) {
  const { formatMessage, locale } = useIntl()
  const isRTL = locale === 'ar'
  const enums: any = useGetEnums()
  const {
    control,
    clearErrors,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useFormContext<ClientFormData>()

  const firstOrLastRequiredMsg = formatMessage({
    id: 'addClient.validation.firstOrLastNameRequired',
  })

  const isCompany = watch('is_company')

  const titleOptions =
    typeof enums?.title_enums === 'object' && enums.title_enums !== null
      ? Object.entries(enums.title_enums).map(([text, value]) => ({
          value: value as number,
          text: text as string,
        }))
      : []

  return (
    <>
      {!hideHeader && (
        <ClientFormSectionHeader
          title={formatMessage({ id: 'addClient.primaryContactDetails' })}
          description={formatMessage({
            id: 'addClient.primaryContactDescription',
          })}
        />
      )}

      <div
        className={
          hideHeader
            ? "flex flex-col gap-5"
            : "flex flex-col gap-5 px-6 pt-6 pb-3"
        }
      >
        <div className="flex flex-col gap-5">
        <div className="flex flex-col md:flex-row gap-2 w-full items-start">
          <div className="w-full md:max-w-[117px] md:w-[117px] md:shrink-0">
            <Controller
              name="title"
              control={control}
              rules={{
                required: formatMessage({ id: 'addClient.validation.titleRequired' }),
              }}
              render={({ field }) => (
                <SyncfusionSelect
                  id="client-title"
                  dataSource={titleOptions}
                  fields={{ text: 'text', value: 'value' }}
                  label={formatMessage({ id: 'addClient.titleLabel' })}
                  placeholder={formatMessage({ id: 'addClient.titlePlaceholder' })}
                  value={field.value ?? undefined}
                  repositionPopupOnOpen={hideHeader}
                  expandPopupToContentWidth={false}
                  zIndex={hideHeader ? 1_000_000 : 1000}
                  change={(e: { value?: ClientTitle | null }) => {
                    const v = (e as { value?: ClientTitle | null })?.value
                    field.onChange(
                      typeof v === 'number' && Number.isFinite(v) ? v : null,
                    )
                  }}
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
                validate: (value, all) => {
                  const f = (value ?? '').trim()
                  const l = (all.last_name ?? '').trim()
                  if (!f && !l) return firstOrLastRequiredMsg
                  if (f && !FORM_REGEX_VALIDATORS.textOnly.test(f)) {
                    return formatMessage({
                      id: 'addClient.validation.firstNameAlphaOnly',
                    })
                  }
                  return true
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="client-first-name"
                  label={formatMessage({ id: 'addClient.firstName' })}
                  placeholder={formatMessage({ id: 'addClient.firstNamePlaceholder' })}
                  value={field.value}
                  change={(e) => {
                    maxLengthChangeHandler(field.onChange, MAX_NAME_LENGTH)(e)
                    void trigger('last_name')
                  }}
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
                validate: (value) => {
                  // const f = (all.first_name ?? '').trim()
                  const l = (value ?? '').trim()
                  // if (!f && !l) return firstOrLastRequiredMsg
                  if (l && !FORM_REGEX_VALIDATORS.textOnly.test(l)) {
                    return formatMessage({
                      id: 'addClient.validation.lastNameAlphaOnly',
                    })
                  }
                  return true
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="client-last-name"
                  label={formatMessage({ id: 'addClient.lastName' })}
                  placeholder={formatMessage({ id: 'addClient.lastNamePlaceholder' })}
                  value={field.value}
                  change={(e) => {
                    maxLengthChangeHandler(field.onChange, MAX_NAME_LENGTH)(e)
                    void trigger('first_name')
                  }}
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
              maxLength: {
                value: MAX_COMPANY_NAME_LENGTH,
                message: formatMessage({ id: 'addClient.validation.companyNameMaxLength' }),
              },
              validate: (value) => {
                const str = value ?? ''
                if (str.length > MAX_COMPANY_NAME_LENGTH) {
                  return formatMessage({ id: 'addClient.validation.companyNameMaxLength' })
                }
                if (isCompany && (str.trim().length ?? 0) === 0) {
                  return formatMessage({ id: 'addClient.validation.companyRequired' })
                }
                return true
              },
            }}
            render={({ field }) => (
              <SyncfusionInput
                id="client-company-name"
                label={formatMessage({ id: 'addClient.companyName' })}
                placeholder={formatMessage({ id: 'addClient.companyNamePlaceholder' })}
                value={field.value}
                change={(e) => {
                  syncfusionChangeHandler(field.onChange)(e)
                  trigger('company_name')
                }}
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
          checked={isCompany}
          change={(checked) => {
            setValue('is_company', checked, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            })
            clearErrors('company_name')
          }}
          label={formatMessage({ id: 'addClient.companyAccountToggle' })}
          enableRtl={isRTL}
        />

        <ClientLanguageSelect
          control={control}
          name="language"
          errors={errors}
          id="client-default-language"
          defaultLanguageKey={DEFAULT_CLIENT_LANGUAGE_KEY}
          repositionPopupOnOpen={hideHeader}
          zIndex={hideHeader ? 1_000_000 : 1000}
        />
        </div>

        {children}
      </div>
    </>
  )
}
