import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";
import type {
  ClientCustomFieldViewRow,
  CustomFieldJsonDtoRow,
} from "@/services/types";

// ─── Client list types ────────────────────────────────────────────────────────

export type ClientStatus = StatusBadgeStatus;

/** Integer from title_enums (useGetEnums()). 0 = NO_TITLE, 1 = MR, etc. */
export type ClientTitle = number;

export interface CommunicationSettings {
  outstanding_quote_follow_ups: boolean;
  overdue_invoice_follow_ups: boolean;
  upcoming_assessment_or_visit_reminders: boolean;
  job_closure_follow_ups: boolean;
}

export interface ClientContact {
  _localId: string;
  id?: number;
  title: ClientTitle;
  title_key?: ClientTitle;
  first_name: string;
  last_name: string;
  role: string;
  language: number;
  phone_country_code: string;
  phone_national_number: string;
  email: string;
  is_billing?: boolean;
  job_closure_follow_ups: boolean;
  upcoming_assessment_or_visit_reminders: boolean;
  outstanding_quote_follow_ups: boolean;
  overdue_invoice_follow_ups: boolean;
}

export interface PropertyAddress {
  _localId?: string;
  id?: number;
  title: string;
  short_address: string;
  street: string;
  city: string;
  province: string;
  is_billing?: boolean;
  custom_fields?: CustomFieldsFormMap | CustomFieldJsonDtoRow[];
}

export interface ClientFormData {
  title: ClientTitle | null;
  first_name: string;
  last_name: string;
  company_name: string;
  is_company: boolean;
  language: number;
  phone_country_code: string;
  phone_national_number: string;
  email: string;
  lead_source_id: string;
  communication_settings: CommunicationSettings;
  is_billing: boolean;
  vat_account_number: string;
  custom_fields: CustomFieldsFormMap;
}

export interface ContactFormData {
  title: ClientTitle;
  first_name: string;
  last_name: string;
  role: string;
  language: number;
  phone_country_code: string;
  phone_national_number: string;
  email: string;
  is_billing: boolean;
  job_closure_follow_ups: boolean;
  upcoming_assessment_or_visit_reminders: boolean;
  outstanding_quote_follow_ups: boolean;
  overdue_invoice_follow_ups: boolean;
}

export interface AddressFormData {
  title: string;
  short_address: string;
  street: string;
  city: string;
  province: string;
}

export const DEFAULT_COMMUNICATION_SETTINGS: CommunicationSettings = {
  outstanding_quote_follow_ups: true,
  overdue_invoice_follow_ups: true,
  upcoming_assessment_or_visit_reminders: true,
  job_closure_follow_ups: true,
};

export interface Client {
  id: string;
  name: string;
  /** Subtitle or role (e.g. "Sales holdings") */
  subtitle?: string;
  status: ClientStatus;
  /** Status id from API (client_status_enum) */
  statusKey: number;
  /** Status label from API (e.g. "Lead", "Active", "Archived") */
  statusLabel: string;
  /** Created-at date used for "Last active at" display */
  lastActiveAt: string;
  addressCount: number;
  title_value: string;
  title_key: number;
}

export interface ClientsFilters {
  date?: string;
  /** Status filter: array of client_status_enum ids (empty = all) */
  status?: string[];
  /** Tag filter: single tag id (empty = all) */
  tag?: string;
  search?: string;
}

// ─── Client detail types ──────────────────────────────────────────────────────

export interface ClientTag {
  id: string;
  label: string;
}

export interface ClientDetail {
  id: string;
  name: string;
  title_value?: string;
  title_key?: number;
  company: string;
  tags: ClientTag[];
  created_at: string;
  statusKey: number;
  statusLabel: string;
  status: ClientStatus;
  phone_country_code: string;
  phone_national_number: string;
  email: string;
  /** Serialized custom fields from the view API (question + value rows). */
  custom_fields?: ClientCustomFieldViewRow[];
  balance?: number | null;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  title?: string;
  title_value?: string;
  title_key?: number;
  email: string;
}

export type { Note, NoteImage } from "./components/viewClient/note/types";

// ─── Property detail types ────────────────────────────────────────────────────

export interface PropertyDetail {
  id: string;
  title: string;
  short_address: string;
  street_1: string;
  city: string;
  province: string;
  is_billing?: boolean;
  tags: ClientTag[];
  createdAt: string;
  client?: ClientDetail;
}
