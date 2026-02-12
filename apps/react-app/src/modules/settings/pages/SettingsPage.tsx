import { useState, useEffect, useRef } from 'react'
import { useIntl } from 'react-intl'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { toast } from 'react-toastify'
import { SettingsSidebar } from '../components/SettingsSidebar'
import { CompanyDetailsTab } from '../components/companyProfile/CompanyDetailsTab'
import { BusinessHoursTab } from '../components/companyProfile/BusinessHoursTab'
import type { CompanyFormData, FormErrors, BusinessHours, RegionalFormData } from '../types'
import TeamManagementList from '../components/manageTeam/TeamManagementList'
import { RegionalDetails } from '../components/companyProfile/RegionalDetails'

export default function SettingsPage() {
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'
  const [activeTab, setActiveTab] = useState('company-settings')
  const [showBusinessHours, setShowBusinessHours] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [shortAddressValid, setShortAddressValid] = useState<boolean | null>(null)
  const [isCheckingAddress, setIsCheckingAddress] = useState(false)
  const autoSaveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSavedDataRef = useRef<any>(null)

  const [formData, setFormData] = useState<CompanyFormData>({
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
  })

  const [regionalData, setRegionalData] = useState<RegionalFormData>({
    country: 'eg',
    timezone: 'Africa/Cairo',
    date_format: 'MMM D, YYYY',
    time_format: '12',
    first_day_of_week: '0',
  })

  const [businessHours, setBusinessHours] = useState<BusinessHours[]>([
    { day: 'Sunday', dayKey: 'settings.sunday', isOpen: true, startTime: new Date(2024, 0, 1, 9, 0), endTime: new Date(2024, 0, 1, 22, 0) },
    { day: 'Monday', dayKey: 'settings.monday', isOpen: true, startTime: new Date(2024, 0, 1, 9, 0), endTime: new Date(2024, 0, 1, 22, 0) },
    { day: 'Tuesday', dayKey: 'settings.tuesday', isOpen: true, startTime: new Date(2024, 0, 1, 9, 0), endTime: new Date(2024, 0, 1, 22, 0) },
    { day: 'Wednesday', dayKey: 'settings.wednesday', isOpen: true, startTime: new Date(2024, 0, 1, 9, 0), endTime: new Date(2024, 0, 1, 22, 0) },
    { day: 'Thursday', dayKey: 'settings.thursday', isOpen: true, startTime: new Date(2024, 0, 1, 9, 0), endTime: new Date(2024, 0, 1, 22, 0) },
    { day: 'Friday', dayKey: 'settings.friday', isOpen: false },
    { day: 'Saturday', dayKey: 'settings.saturday', isOpen: false },
  ])

  const [errors, setErrors] = useState<FormErrors>({})

  // Initialize last saved data
  useEffect(() => {
    lastSavedDataRef.current = JSON.stringify({ formData, businessHours, showBusinessHours })
  }, [])

  // Auto-save every 30 seconds
  useEffect(() => {
    if (hasUnsavedChanges) {
      autoSaveTimerRef.current = setInterval(() => {
        handleAutoSave()
      }, 30000) // 30 seconds

      return () => {
        if (autoSaveTimerRef.current) {
          clearInterval(autoSaveTimerRef.current)
        }
      }
    }
  }, [hasUnsavedChanges, formData, businessHours, showBusinessHours])

  // Warn user before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault()
        e.returnValue = ''
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Detect country code from browser
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (timezone.includes('Riyadh') || timezone.includes('Riyadh')) {
      setFormData((prev) => ({ ...prev, phoneCode: '+966' }))
    }
  }, [])

  const handleAutoSave = async () => {
    try {
      console.log('Auto-saving draft...')
    } catch (error) {
      console.error('Auto-save failed:', error)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (formData.company_name && formData.company_name.length < 2) {
      newErrors.companyName = intl.formatMessage({ id: 'validation.companyNameMin' })
    }

    if (formData.phone_number) {
      const phoneRegex = /^[0-9+\-\s()]+$/
      if (!phoneRegex.test(formData.phone_number)) {
        newErrors.phoneNumber = intl.formatMessage({ id: 'validation.phoneInvalid' })
      }
    }

    if (formData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        newErrors.email = intl.formatMessage({ id: 'validation.emailFormat' })
      }
    }

    if (!formData.street1) {
      newErrors.street1 = intl.formatMessage({ id: 'validation.streetRequired' })
    } else if (formData.street1.length < 5) {
      newErrors.street1 = intl.formatMessage({ id: 'validation.streetMin' })
    }

    if (formData.city) {
      const cityRegex = /^[a-zA-Z\u0600-\u06FF\s]+$/
      if (!cityRegex.test(formData.city)) {
        newErrors.city = intl.formatMessage({ id: 'validation.cityProvinceInvalid' })
      }
    }

    if (formData.province) {
      const provinceRegex = /^[a-zA-Z\u0600-\u06FF\s]+$/
      if (!provinceRegex.test(formData.province)) {
        newErrors.province = intl.formatMessage({ id: 'validation.cityProvinceInvalid' })
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field: keyof CompanyFormData, value: string) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value }
      const currentState = JSON.stringify({ formData: newData, businessHours, showBusinessHours })
      setHasUnsavedChanges(currentState !== lastSavedDataRef.current)
      return newData
    })
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleCheckAddress = async () => {
    if (!formData.short_address) return

    setIsCheckingAddress(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      const isValid = formData.short_address.length >= 5
      setShortAddressValid(isValid)

      if (!isValid) {
        setErrors((prev) => ({
          ...prev,
          shortAddress: intl.formatMessage({ id: 'validation.shortAddressInvalid' }),
        }))
      } else {
        setErrors((prev) => {
          const newErrors = { ...prev }
          delete newErrors.shortAddress
          return newErrors
        })
      }
    } catch (error) {
      setShortAddressValid(false)
      setErrors((prev) => ({
        ...prev,
        shortAddress: intl.formatMessage({ id: 'validation.shortAddressInvalid' }),
      }))
    } finally {
      setIsCheckingAddress(false)
    }
  }

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error(intl.formatMessage({ id: 'validation.emailInvalid' }))
      return
    }

    if (formData.short_address && shortAddressValid === false) {
      toast.error(intl.formatMessage({ id: 'validation.shortAddressInvalid' }))
      return
    }

    setIsSaving(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      lastSavedDataRef.current = JSON.stringify({ formData, businessHours, showBusinessHours })
      setHasUnsavedChanges(false)
      toast.success(intl.formatMessage({ id: 'settings.changesSaved' }))
    } catch (error: any) {
      if (error.message?.includes('email')) {
        setErrors((prev) => ({
          ...prev,
          email: intl.formatMessage({ id: 'validation.emailUnique' }),
        }))
      }
      toast.error(error.message || 'Failed to save changes')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm(
        isRTL
          ? 'هل أنت متأكد من إلغاء التغييرات غير المحفوظة؟'
          : 'Are you sure you want to discard unsaved changes?'
      )
      if (!confirmed) return
    }

    if (lastSavedDataRef.current) {
      const saved = JSON.parse(lastSavedDataRef.current)
      setFormData(saved.formData)
      setBusinessHours(saved.businessHours)
      setShowBusinessHours(saved.showBusinessHours)
    }
    setHasUnsavedChanges(false)
    setErrors({})
    setShortAddressValid(null)
  }

  const handleUnsavedChanges = () => {
    setHasUnsavedChanges(true)
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'company-settings':
        return (
          <div className="flex gap-5 flex-col">
            <CompanyDetailsTab
              formData={formData}
              errors={errors}
              shortAddressValid={shortAddressValid}
              isCheckingAddress={isCheckingAddress}
              onInputChange={handleInputChange}
              onCheckAddress={handleCheckAddress}
              onShortAddressChange={() => setShortAddressValid(null)}
            />
            <RegionalDetails
              formData={regionalData}
              onInputChange={(field, value) => {
                setRegionalData((prev) => ({ ...prev, [field]: value }))
                handleUnsavedChanges()
              }}
            />
            <BusinessHoursTab
              businessHours={businessHours}
              showBusinessHours={showBusinessHours}
              onBusinessHoursChange={(hours) => {
                setBusinessHours(hours)
                handleUnsavedChanges()
              }}
              onShowBusinessHoursChange={(show) => {
                setShowBusinessHours(show)
                handleUnsavedChanges()
              }}
              onUnsavedChanges={handleUnsavedChanges}
            />
          </div>
        )
      case 'business-profile':
      case 'products-services':
      case 'custom-fields':
      case 'automations':
      case 'manage-team':
        return <TeamManagementList />
      case 'work-settings':
      case 'schedule':
      case 'location-services':
      case 'route-optimization':
      case 'job-forms':
      case 'client-hub':
      case 'emails-text-messages':
      case 'requests':
      case 'bookings':
      case 'payment-integrations':
        return (
          <div className="w-full">
            <h2 className={`text-2xl font-bold text-gray-900 mb-4 ${isRTL ? 'text-right' : 'text-left'}`}>
              {intl.formatMessage({ id: `settings.sidebar.${activeTab.replace(/-/g, '')}` as any }) || activeTab}
            </h2>
            <p className="text-gray-600">
              {intl.formatMessage({ id: 'settings.title' })} - {activeTab}
            </p>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className={`min-h-screen bg-[#f5f5f5] ${isRTL ? 'rtl' : 'ltr'}`}>
      <div className="flex">
        {/* Left Sidebar Navigation */}

        {/* Main Content Area */}
        <main className="flex-1 p-8">
          <div className="flex justify-center gap-4">
            <SettingsSidebar activeTab={activeTab} onTabChange={setActiveTab} />
            <div>
              {renderActiveTab()}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
