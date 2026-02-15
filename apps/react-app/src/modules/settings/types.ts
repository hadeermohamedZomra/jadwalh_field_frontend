export interface NavItem {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  isActive?: boolean;
}

export interface NavCategory {
  titleKey: string;
  items: NavItem[];
}

export interface DaySchedule {
  is_open: number;
  start: string | null;
  end: string | null;
}

export interface BusinessHours {
  sunday: DaySchedule;
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
}

export interface FormErrors {
  companyName?: string;
  phoneNumber?: string;
  email?: string;
  street1?: string;
  city?: string;
  province?: string;
  shortAddress?: string;
  [key: string]: string | undefined;
}

export interface CompanyFormData {
    company_name: string;
    phone_code: string;
    phone_number: string;
    email: string;
    address_title: string;
    street_1: string;
    city: string;
    province: string;
    short_address: string;
    country: string;
    timezone: string;
    date_format: string;
    time_format: string;
    first_day_of_week: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  lastLogin: string;
  status: string;
}