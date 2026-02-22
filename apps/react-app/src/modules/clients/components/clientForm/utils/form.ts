import type {
  AddressFormData,
  ClientContact,
  ClientFormData,
  CommunicationSettings,
  ContactFormData,
  PropertyAddress,
} from '../../../types'
import type {
  AddClientDto,
  ClientCommunicationSettingsDto,
  EditClientDto,
  PropertyAddressDto,
} from '@/services/types'

export const MAX_NAME_LENGTH = 100
export const MAX_COMPANY_NAME_LENGTH = 100
export const MAX_ROLE_LENGTH = 100
export const MAX_ADDRESS_LENGTH = 100
export const MAX_LEAD_SOURCE_LENGTH = 50

export function syncfusionChangeHandler(
  onChange: (value: string) => void,
): (e: { value?: string }) => void {
  return (e) => onChange(e?.value ?? '')
}

export function maxLengthChangeHandler(
  onChange: (value: string) => void,
  maxLength: number,
): (e: { value?: string }) => void {
  return (e) => {
    const val = e?.value ?? ''
    if (val.length <= maxLength) onChange(val)
  }
}

function toNumberBoolean(value: boolean): number {
  return value ? 1 : 0
}

function normalizeTitle(title: string): string {
  return title || ''
}

function normalizeLeadSourceId(value: string): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function communicationToDto(
  communication: CommunicationSettings,
): ClientCommunicationSettingsDto {
  return {
    outstanding_quote_followups: toNumberBoolean(
      communication.outstanding_quote_followups,
    ),
    overdue_invoice_followups: toNumberBoolean(
      communication.overdue_invoice_followups,
    ),
    upcoming_visit_reminders: toNumberBoolean(
      communication.upcoming_visit_reminders,
    ),
    job_closure_followups: toNumberBoolean(communication.job_closure_followups),
  }
}

function mapContactsToDto(contacts: ClientContact[]) {
  return contacts.map((contact) => ({
    id: contact.id,
    title: normalizeTitle(contact.title),
    first_name: contact.first_name,
    last_name: contact.last_name,
    role: contact.role,
    is_billing_contact: toNumberBoolean(contact.is_billing_contact),
    phone_country_code: contact.phone_code,
    phone_national_number: contact.phone_number,
    email: contact.email,
    communication_settings: communicationToDto(contact.communication_settings),
  }))
}

function mapAddressesToDto(addresses: PropertyAddress[]): PropertyAddressDto[] {
  return addresses.map((address) => ({
    id: address.id,
    title: address.title,
    short_address: address.short_address,
    street_1: address.street_1,
    city: address.city,
    province: address.province,
  }))
}

export function buildAddDto(
  formData: ClientFormData,
  contacts: ClientContact[],
  addresses: PropertyAddress[],
): AddClientDto {
  return {
    title: normalizeTitle(formData.title),
    first_name: formData.first_name,
    last_name: formData.last_name,
    company_name: formData.company_name || undefined,
    is_company_account: toNumberBoolean(formData.is_company_account),
    phone_country_code: formData.phone_code,
    phone_national_number: formData.phone_number,
    email: formData.email,
    lead_source_id: normalizeLeadSourceId(formData.lead_source_id),
    communication_settings: communicationToDto(formData.communication_settings),
    contacts: mapContactsToDto(contacts),
    addresses: mapAddressesToDto(addresses),
  }
}

export function buildEditDto(
  formData: ClientFormData,
  contacts: ClientContact[],
  addresses: PropertyAddress[],
): EditClientDto {
  return {
    ...buildAddDto(formData, contacts, addresses),
    _method: 'PUT',
  }
}

export function normalizeContactFormData(contact: ClientContact): ContactFormData {
  return {
    title: contact.title,
    first_name: contact.first_name,
    last_name: contact.last_name,
    role: contact.role,
    is_billing_contact: contact.is_billing_contact,
    phone_code: contact.phone_code,
    phone_number: contact.phone_number,
    email: contact.email,
    communication_settings: contact.communication_settings,
  }
}

export function normalizeAddressFormData(address: PropertyAddress): AddressFormData {
  return {
    title: address.title,
    short_address: address.short_address,
    street_1: address.street_1,
    city: address.city,
    province: address.province,
  }
}
