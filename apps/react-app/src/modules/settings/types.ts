import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

export interface NavItem {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  isActive?: boolean;
  visible?: boolean;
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

export interface CompanyTaxRate {
  /** Stable client-side key for grouping and field arrays; not sent to API. */
  client_id: string;
  /** Server id when loaded from API */
  id?: number;
  name: string;
  rate_percent: string;
  internal_description: string;
  is_default: boolean;
}

export interface CompanyTaxGroup {
  client_id: string;
  id?: number;
  name: string;
  internal_description: string;
  /** When true, this group is the company default (if API supports it). */
  is_default?: boolean;
  /** References `CompanyTaxRate.client_id` of single taxes included in this group. */
  member_client_ids: string[];
  /** Server ids of member taxes (from API `member_tax_ids`). */
  member_tax_ids?: number[];
}

export interface FinanceAccount {
  client_id: string;
  id?: number;
  title_en: string;
  title_ar: string;
  account_type: "bank" | "cash";
  is_system?: boolean;
}

export interface CompanyFormData {
  company_name_en: string;
  company_name_ar: string;
  phone_country_code: string;
  phone_national_number: string;
  email: string;
  cr_number: string;
  tax_id_name: string;
  tax_id: string;
  /** Server id of the default tax (single rate or group); mutually exclusive across both lists. */
  default_tax_id: number | null;
  tax_rates: CompanyTaxRate[];
  tax_groups: CompanyTaxGroup[];
  finance_accounts: FinanceAccount[];
  address_title_en: string;
  address_title_ar: string;
  street_1_en: string;
  street_1_ar: string;
  city_en: string;
  city_ar: string;
  province_en: string;
  province_ar: string;
  short_address: string;
  vat_number: string;
  country: string;
  timezone: string;
  date_format: string;
  time_format: string;
  first_day_of_week: string;
}

export type { TeamMember } from "@/services/types";

export type PermissionLevel = string;

export interface MemberSchedule {
  sunday: DaySchedule;
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
}

export interface AddMemberFormData {
  image: File | null;
  first_name: string;
  last_name: string;
  phone_code: string;
  phone_number: string;
  email: string;
  street_1: string;
  city: string;
  province: string;
  short_address: string;
  schedule: MemberSchedule;
  permission_level: PermissionLevel;
  reassign_invoice_reminders: boolean;
  surveys_opt_in: boolean;
  invitation_language: string;
  custom_fields: CustomFieldsFormMap;
}

export interface TeamMemberDetail {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_code: string;
  phone_number: string;
  photo_url: string | null;
  street_1: string;
  city: string;
  province: string;
  short_address: string;
  schedule: MemberSchedule | null;
  permission_level: PermissionLevel;
  reassign_invoice_reminders: boolean;
  surveys_opt_in: boolean;
  invitation_language: string;
  isOwner: boolean;
  status_key: number;
}
