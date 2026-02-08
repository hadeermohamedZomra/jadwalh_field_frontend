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
  day: string
  dayKey: string
  isOpen: boolean
  startTime?: Date
  endTime?: Date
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
  companyName: string
  crNumber: string
  taxId: string
  phoneCode: string
  phoneNumber: string
  email: string
  addressTitle: string
  street1: string
  city: string
  province: string
  shortAddress: string
}
