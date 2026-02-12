export interface NavItem {
  id: string
  labelKey: string
  icon: React.ReactNode
  isActive?: boolean
}

export interface NavCategory {
  titleKey: string
  items: NavItem[]
}

export interface BusinessHours {
  day: {
    is_open: number
    start: string
    end: string
  }
}

export interface FormErrors {
  companyName?: string
  phoneNumber?: string
  email?: string
  street1?: string
  city?: string
  province?: string
  shortAddress?: string
  [key: string]: string | undefined
}

export interface CompanyFormData {
  company_name: string
  cr_number: string
  tax_id: string
  phone_code: string
  phone_number: string
  email: string
  address_title: string
  street1: string
  city: string
  province: string
  short_address: string
}

export interface RegionalFormData {
  country: string
  timezone: string
  date_format: string
  time_format: string
  first_day_of_week: string
}
