import { useEffect } from 'react'
import { useIntl } from 'react-intl'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { SyncfusionSelect, FormLabel } from '@jadwalh-field/ui'
import type { RegionalFormData } from '../../types'

const countryOptions = [
  { value: 'eg', text: 'Egypt' },
  { value: 'sa', text: 'Saudi Arabia' },
  { value: 'ae', text: 'United Arab Emirates' },
  { value: 'us', text: 'United States' },
  { value: 'uk', text: 'United Kingdom' },
]

const timezoneOptions = [
  { value: 'Africa/Cairo', text: '(GMT+02:00) Africa/Cairo' },
  { value: 'Asia/Riyadh', text: '(GMT+03:00) Asia/Riyadh' },
  { value: 'Asia/Dubai', text: '(GMT+04:00) Asia/Dubai' },
  { value: 'America/New_York', text: '(GMT-05:00) America/New_York' },
  { value: 'Europe/London', text: '(GMT+00:00) Europe/London' },
]

const dateFormatOptions = [
  { value: 'MMM D, YYYY', text: 'Jan 31, 2026' },
  { value: 'DD/MM/YYYY', text: '31/01/2026' },
  { value: 'YYYY-MM-DD', text: '2026-01-31' },
  { value: 'MM/DD/YYYY', text: '01/31/2026' },
]

const timeFormatOptions = [
  { value: '12', text: '12 Hour (1:30PM)' },
  { value: '24', text: '24 Hour (13:30)' },
]

const firstDayOptions = [
  { value: '0', text: 'Sunday' },
  { value: '1', text: 'Monday' },
  { value: '6', text: 'Saturday' },
]

interface RegionalDetailsProps {
  formData?: RegionalFormData
  onInputChange?: (field: keyof RegionalFormData, value: string) => void
}

const defaultRegionalData: RegionalFormData = {
  country: 'eg',
  timezone: 'Africa/Cairo',
  date_format: 'MMM D, YYYY',
  time_format: '12',
  first_day_of_week: '0',
}

export function RegionalDetails({ formData, onInputChange }: RegionalDetailsProps) {
  const { formatMessage } = useIntl()
  const data = formData ?? defaultRegionalData

  const methods = useForm<RegionalFormData>({
    defaultValues: data,
  })
  const { control, reset } = methods

  useEffect(() => {
    if (formData) reset(formData)
  }, [formData, reset])

  const handleChange = (field: keyof RegionalFormData) => (e: { value?: string }) => {
    const value = (e as { value?: string })?.value ?? ''
    onInputChange?.(field, value)
  }

  return (
    <div className="w-[630px] bg-white max-w-[630px] rounded-lg border-[0.5px] border-[#3C3C434A]">
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: 'settings.regionalSettings' })}
        </h2>
      </div>

      <FormProvider {...methods}>
        <div className="p-4 flex flex-col gap-5">
          <div>
            <FormLabel className="block mb-1">{formatMessage({ id: 'settings.country' })}</FormLabel>
            <Controller
              name="country"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={countryOptions}
                  fields={{ text: 'text', value: 'value' }}
                  value={field.value}
                  change={(e) => {
                    field.onChange((e as { value?: string })?.value ?? '')
                    handleChange('country')(e)
                  }}
                />
              )}
            />
          </div>

          <div>
            <FormLabel className="block mb-1">{formatMessage({ id: 'settings.timezone' })}</FormLabel>
            <Controller
              name="timezone"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={timezoneOptions}
                  fields={{ text: 'text', value: 'value' }}
                  value={field.value}
                  change={(e) => {
                    field.onChange((e as { value?: string })?.value ?? '')
                    handleChange('timezone')(e)
                  }}
                />
              )}
            />
          </div>

          <div>
            <FormLabel className="block mb-1">{formatMessage({ id: 'settings.dateFormat' })}</FormLabel>
            <Controller
              name="date_format"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={dateFormatOptions}
                  fields={{ text: 'text', value: 'value' }}
                  value={field.value}
                  change={(e) => {
                    field.onChange((e as { value?: string })?.value ?? '')
                    handleChange('date_format')(e)
                  }}
                />
              )}
            />
          </div>

          <div>
            <FormLabel className="block mb-1">{formatMessage({ id: 'settings.timeFormat' })}</FormLabel>
            <Controller
              name="time_format"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={timeFormatOptions}
                  fields={{ text: 'text', value: 'value' }}
                  value={field.value}
                  change={(e) => {
                    field.onChange((e as { value?: string })?.value ?? '')
                    handleChange('time_format')(e)
                  }}
                />
              )}
            />
          </div>

          <div>
            <FormLabel className="block mb-1">{formatMessage({ id: 'settings.firstDayOfWeek' })}</FormLabel>
            <Controller
              name="first_day_of_week"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={firstDayOptions}
                  fields={{ text: 'text', value: 'value' }}
                  value={field.value}
                  change={(e) => {
                    field.onChange((e as { value?: string })?.value ?? '')
                    handleChange('first_day_of_week')(e)
                  }}
                />
              )}
            />
          </div>
        </div>
      </FormProvider>
    </div>
  )
}
