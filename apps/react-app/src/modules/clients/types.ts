import type { StatusBadgeStatus } from '@jadwalh-field/ui'

// ─── Client list types ────────────────────────────────────────────────────────

export type ClientStatus = StatusBadgeStatus

export type ClientTitle = '' | 'mr' | 'ms' | 'mrs' | 'miss' | 'dr'

export interface CommunicationSettings {
  outstanding_quote_followups: boolean
  overdue_invoice_followups: boolean
  upcoming_visit_reminders: boolean
  job_closure_followups: boolean
}

export interface ClientContact {
  _localId: string
  id?: number
  title: ClientTitle
  first_name: string
  last_name: string
  role: string
  is_billing_contact: boolean
  phone_code: string
  phone_number: string
  email: string
  communication_settings: CommunicationSettings
}

export interface PropertyAddress {
  _localId: string
  id?: number
  title: string
  short_address: string
  street_1: string
  city: string
  province: string
}

export interface ClientFormData {
  title: ClientTitle
  first_name: string
  last_name: string
  company_name: string
  is_company_account: boolean
  phone_code: string
  phone_number: string
  email: string
  lead_source_id: string
  communication_settings: CommunicationSettings
}

export interface ContactFormData {
  title: ClientTitle
  first_name: string
  last_name: string
  role: string
  is_billing_contact: boolean
  phone_code: string
  phone_number: string
  email: string
  communication_settings: CommunicationSettings
}

export interface AddressFormData {
  title: string
  short_address: string
  street_1: string
  city: string
  province: string
}

export const CLIENT_TITLE_OPTIONS: Array<{ value: ClientTitle; textKey: string }> = [
  { value: '', textKey: 'addClient.noTitle' },
  { value: 'mr', textKey: 'addClient.titleMr' },
  { value: 'ms', textKey: 'addClient.titleMs' },
  { value: 'mrs', textKey: 'addClient.titleMrs' },
  { value: 'miss', textKey: 'addClient.titleMiss' },
  { value: 'dr', textKey: 'addClient.titleDr' },
]

export const DEFAULT_COMMUNICATION_SETTINGS: CommunicationSettings = {
  outstanding_quote_followups: true,
  overdue_invoice_followups: true,
  upcoming_visit_reminders: true,
  job_closure_followups: true,
}

export interface Client {
  id: string
  name: string
  /** Subtitle or role (e.g. "Sales holdings") */
  subtitle?: string
  status: ClientStatus
  /** Last activity timestamp for "Last active at" and relative time */
  lastActiveAt: string
  /** Relative time label (e.g. "1 Minute ago") */
  lastActivityLabel: string
  addressCount: number
}

export interface ClientsFilters {
  date?: string
  /** Status filter: '' for all, or client_status_enum key as string (e.g. "1", "2") */
  status?: string
  search?: string
}

// ─── Client detail types ──────────────────────────────────────────────────────

export interface ClientTag {
  id: string
  label: string
  color: string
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
}

export interface NoteImage {
  id: string
  url: string
  name: string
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
