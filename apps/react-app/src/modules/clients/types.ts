import type { StatusBadgeStatus } from '@jadwalh-field/ui'

// ─── Client list types ────────────────────────────────────────────────────────

export type ClientStatus = StatusBadgeStatus

/** Integer from title_enums (useGetEnums()). 0 = NO_TITLE, 1 = MR, etc. */
export type ClientTitle = number

export interface CommunicationSettings {
  outstanding_quote_follow_ups: boolean
  overdue_invoice_follow_ups: boolean
  upcoming_assessment_or_visit_reminders: boolean
  job_closure_follow_ups: boolean
}

export interface ClientContact {
  _localId: string
  id?: number
  title: ClientTitle
  first_name: string
  last_name: string
  role: string
  phone_country_code: string
  phone_national_number: string
  email: string
  job_closure_follow_ups: boolean
  upcoming_assessment_or_visit_reminders: boolean
  outstanding_quote_follow_ups: boolean
  overdue_invoice_follow_ups: boolean
}

export interface PropertyAddress {
  _localId?: string
  id?: number
  title: string
  short_address: string
  street: string
  city: string
  province: string
}

export interface ClientFormData {
  title: ClientTitle | null
  first_name: string
  last_name: string
  company_name: string
  is_company: boolean
  phone_country_code: string
  phone_national_number: string
  email: string
  lead_source_id: string
  communication_settings: CommunicationSettings
}

export interface ContactFormData {
  title: ClientTitle
  first_name: string
  last_name: string
  role: string
  phone_country_code: string
  phone_national_number: string
  email: string
  job_closure_follow_ups: boolean
  upcoming_assessment_or_visit_reminders: boolean
  outstanding_quote_follow_ups: boolean
  overdue_invoice_follow_ups: boolean
}

export interface AddressFormData {
  title: string
  short_address: string
  street: string
  city: string
  province: string
}

export const DEFAULT_COMMUNICATION_SETTINGS: CommunicationSettings = {
  outstanding_quote_follow_ups: true,
  overdue_invoice_follow_ups: true,
  upcoming_assessment_or_visit_reminders: true,
  job_closure_follow_ups: true,
}

export interface Client {
  id: string
  name: string
  /** Subtitle or role (e.g. "Sales holdings") */
  subtitle?: string
  status: ClientStatus
  /** Status id from API (client_status_enum) */
  statusKey: number
  /** Status label from API (e.g. "Lead", "Active", "Archived") */
  statusLabel: string
  /** Created-at date used for "Last active at" display */
  lastActiveAt: string
  addressCount: number
}

export interface ClientsFilters {
  date?: string
  /** Status filter: array of client_status_enum ids (empty = all) */
  status?: string[]
  search?: string
}

// ─── Client detail types ──────────────────────────────────────────────────────

export interface ClientTag {
  id: string
  label: string
}

export interface ClientDetail {
  id: string
  name: string
  company: string
  tags: ClientTag[]
  createdAt: string
}

export interface Contact {
  id: string
  name: string
  phone: string
  title?: string
}

export interface NoteImage {
  id: string
  url: string
  name: string
  size?: number
}

export interface Note {
  id: string
  authorFirstName: string
  authorLastName: string
  authorAvatar?: string
  createdAt: string
  content: string
  images?: NoteImage[]
  linkedTo?: {
    requests: boolean
    quotes: boolean
    jobs: boolean
    invoices: boolean
  }
}

// ─── Property detail types ────────────────────────────────────────────────────

export interface PropertyDetail {
  id: string
  title: string
  short_address: string
  street_1: string
  city: string
  province: string
  tags: ClientTag[]
  createdAt: string
}
