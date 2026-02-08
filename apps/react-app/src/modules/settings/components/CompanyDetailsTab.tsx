import React from 'react'
import { useIntl } from 'react-intl'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { SyncfusionInput } from '@jadwalh-field/ui'
import { SyncfusionSelect } from '@jadwalh-field/ui'
import { FiCheckCircle, FiXCircle } from 'react-icons/fi'
import type { CompanyFormData, FormErrors } from '../types'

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
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'

  return (
    <div className="w-[630px] bg-white max-w-[630px] rounded-lg border-[0.5px] border-[#3C3C434A]">
      {/* Profile Picture and Title */}
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className={`text-lg font-medium text-[#111827] py-[12px]`}>
          {intl.formatMessage({ id: 'settings.companyDetails' })}
        </h2>
      </div>

      {/* Company Details Form */}
      <div className="p-4 flex flex-col gap-5">
        {/* Company Name */}
        <div>
          <label className={`block text-sm font-medium text-[#374151] mb-1`}>
            {intl.formatMessage({ id: 'settings.companyName' })}
          </label>
          <SyncfusionInput
            value={formData.companyName}
            placeholder={''}
            change={(e: any) => onInputChange('companyName', e.value || '')}
          />
          {errors.companyName && (
            <p className={`text-sm text-red-600 mt-1 ${isRTL ? 'text-right' : 'text-left'}`}>
              {errors.companyName}
            </p>
          )}
        </div>

        {/* CR Number */}
        <div>
          <label className={`block text-sm font-medium text-gray-700 mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            {intl.formatMessage({ id: 'settings.crNumber' })}
          </label>
          <SyncfusionInput
            placeholder={''}
            value={formData.crNumber}
            change={(e: any) => onInputChange('crNumber', e.value || '')}
          />
        </div>

        {/* Tax ID */}
        <div>
          <label className={`block text-sm font-medium text-[#374151] mb-1`}>
            {intl.formatMessage({ id: 'settings.taxId' })}
          </label>
          <SyncfusionInput
            value={formData.taxId}
            placeholder={''}
            change={(e: any) => onInputChange('taxId', e.value || '')}
          />
        </div>

        {/* Phone Number */}
        <div>
          <label className={`block text-sm font-medium text-[#374151] mb-1`}>
            {intl.formatMessage({ id: 'settings.phoneNumber' })}
          </label>
          <div className="flex gap-2">
            <div className="w-20">
              <SyncfusionSelect
                placeholder={''}
                dataSource={countryCodes}
                fields={{ value: 'value', text: 'text' }}
                value={formData.phoneCode}
                change={(e: any) => onInputChange('phoneCode', e.value || '+1')}
              />
            </div>
            <div className="flex-1">
              <SyncfusionInput
                type="tel"
                value={formData.phoneNumber}
                placeholder={''}
                change={(e: any) => onInputChange('phoneNumber', e.value || '')}
              />
            </div>
          </div>
          {errors.phoneNumber && (
            <p className={`text-sm text-red-600 mt-1`}>
              {errors.phoneNumber}
            </p>
          )}
        </div>

        {/* Email Address */}
        <div>
          <label className={`block text-sm font-medium text-[#374151] mb-1`}>
            {intl.formatMessage({ id: 'settings.email' })}
          </label>
          <SyncfusionInput
            type="email"
            placeholder={''}
            value={formData.email}
            change={(e: any) => onInputChange('email', e.value || '')}
          />
          {errors.email && (
            <p className={`text-sm text-red-600 mt-1`}>
              {errors.email}
            </p>
          )}
        </div>

        {/* Address Section */}
        <div className="flex flex-col gap-5">
          <h3 className={`text-lg font-semibold text-[#111827]`}>
            {intl.formatMessage({ id: 'settings.address' })}
          </h3>

          <div className="flex flex-col gap-5">
            {/* Title */}
            <div>
              <label className={`block text-sm font-medium text-[#374151] mb-1`}>
                {intl.formatMessage({ id: 'settings.addressTitle' })}
              </label>
              <SyncfusionInput
                value={formData.addressTitle}
                placeholder={''}
                change={(e: any) => onInputChange('addressTitle', e.value || '')}
              />
            </div>

            {/* Street 1 */}
            <div>
              <label className={`block text-sm font-medium text-[#374151] mb-1`}>
                {intl.formatMessage({ id: 'settings.street1' })}
              </label>
              <SyncfusionInput
                value={formData.street1}
                placeholder={''}
                change={(e: any) => onInputChange('street1', e.value || '')}
              />
              {errors.street1 && (
                <p className={`text-sm text-red-600 mt-1`}>
                  {errors.street1}
                </p>
              )}
            </div>

            {/* City and Province */}
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className={`block text-sm font-medium text-[#374151] mb-1`}>
                  {intl.formatMessage({ id: 'settings.city' })}
                </label>
                <SyncfusionInput
                  value={formData.city}
                  placeholder={''}
                  change={(e: any) => onInputChange('city', e.value || '')}
                />
                {errors.city && (
                  <p className={`text-sm text-red-600 mt-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                    {errors.city}
                  </p>
                )}
              </div>
              <div>
                <label className={`block text-sm font-medium text-[#374151] mb-1`}>
                  {intl.formatMessage({ id: 'settings.province' })}
                </label>
                <SyncfusionInput
                  value={formData.province}
                  placeholder={''}
                  change={(e: any) => onInputChange('province', e.value || '')}
                />
                {errors.province && (
                  <p className={`text-sm text-red-600 mt-1`}>
                    {errors.province}
                  </p>
                )}
              </div>
            </div>

            {/* Short Address with Check Button */}
            <div>
              <label className={`block text-sm font-medium text-[#374151] mb-1`}>
                {intl.formatMessage({ id: 'settings.shortAddress' })}
              </label>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <SyncfusionInput
                    value={formData.shortAddress}
                    placeholder={''}
                    change={(e: any) => {
                      onInputChange('shortAddress', e.value || '')
                      onShortAddressChange?.()
                    }}
                  />
                  {shortAddressValid === true && (
                    <FiCheckCircle className={`absolute top-1/2 transform -translate-y-1/2 text-green-500 ${isRTL ? 'left-3' : 'right-3'}`} size={20} />
                  )}
                  {shortAddressValid === false && (
                    <FiXCircle className={`absolute top-1/2 transform -translate-y-1/2 text-red-500 ${isRTL ? 'left-3' : 'right-3'}`} size={20} />
                  )}
                </div>
              </div>
              {errors.shortAddress && (
                <p className={`text-sm text-red-600 mt-1`}>
                  {errors.shortAddress}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
