import type {
  AddressFormData,
  ClientContact,
  ClientFormData,
  ContactFormData,
  PropertyAddress,
} from "../../../types";
import type {
  CustomFieldRenderDefinition,
  CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";
import { buildCustomFieldsJsonPayload } from "@/modules/customFields/form/customFieldFormValues";
import type {
  AddClientDto,
  ClientContactDto,
  Contact,
  EditClientDto,
  LeadSourceApi,
  PropertyAddressDto,
  CustomFieldJsonDtoRow,
} from "@/services/types";
import { DEFAULT_CLIENT_LANGUAGE_KEY } from "../../../utils/clientLanguage";

export const MAX_NAME_LENGTH = 100;
export const MAX_COMPANY_NAME_LENGTH = 100;
export const MAX_ROLE_LENGTH = 100;
export const MAX_ADDRESS_LENGTH = 100;
export const MAX_LEAD_SOURCE_LENGTH = 50;

/** @deprecated Legacy fallback when the API omits `is_custom` on all items. */
const BUILTIN_LEAD_SOURCE_COUNT = 5;

export function leadSourcesDefineCustomViaApi(
  leadSources: LeadSourceApi[],
): boolean {
  return leadSources.some(
    (s) => s.is_custom !== undefined && s.is_custom !== null,
  );
}

/** True when the API marks this row as a custom (user-created) lead source. */
export function isCustomLeadSourceItem(source: LeadSourceApi): boolean {
  return source.is_custom === true || source.is_custom === 1;
}

export function isCustomLeadSourceSelection(
  leadSources: LeadSourceApi[],
  selectedId: string | undefined,
): boolean {
  if (!selectedId) return false;
  const item = leadSources.find((x) => String(x.id) === selectedId);
  if (!item) return false;
  if (leadSourcesDefineCustomViaApi(leadSources)) {
    return isCustomLeadSourceItem(item);
  }
  const idx = leadSources.findIndex((x) => String(x.id) === selectedId);
  return idx >= BUILTIN_LEAD_SOURCE_COUNT;
}

export function getCustomLeadSources(
  leadSources: LeadSourceApi[],
): LeadSourceApi[] {
  if (leadSourcesDefineCustomViaApi(leadSources)) {
    return leadSources.filter(isCustomLeadSourceItem);
  }
  return leadSources.slice(BUILTIN_LEAD_SOURCE_COUNT);
}

export function hasAnyCustomLeadSource(leadSources: LeadSourceApi[]): boolean {
  if (leadSourcesDefineCustomViaApi(leadSources)) {
    return leadSources.some(isCustomLeadSourceItem);
  }
  return leadSources.length > BUILTIN_LEAD_SOURCE_COUNT;
}

export function syncfusionChangeHandler(
  onChange: (value: string) => void,
): (e: { value?: string }) => void {
  return (e) => onChange(e?.value ?? "");
}

export function maxLengthChangeHandler(
  onChange: (value: string) => void,
  maxLength: number,
): (e: { value?: string }) => void {
  return (e) => {
    const val = e?.value ?? "";
    if (val.length <= maxLength) onChange(val);
  };
}

function normalizeTitleToNumber(
  value: string | number | null | undefined,
): number {
  if (value == null) return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeLeadSourceId(value: string): number {
  if (!value) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function mapContactsToDto(contacts: ClientContact[]): ClientContactDto[] {
  return contacts.map((c) => mapContactToDto(c));
}

/** Map a single contact for add/edit contact API (POST/PUT .../contacts). */
export function mapContactToContactApi(contact: ClientContact): Contact {
  return {
    id: contact.id,
    title: normalizeTitleToNumber(contact.title),
    first_name: contact.first_name,
    last_name: contact.last_name,
    role: contact.role,
    language: contact.language ?? DEFAULT_CLIENT_LANGUAGE_KEY,
    phone_country_code: contact.phone_country_code,
    phone_national_number: contact.phone_national_number,
    email: contact.email,
    is_billing: contact.is_billing ?? false,
    job_closure_follow_ups: contact.job_closure_follow_ups,
    upcoming_assessment_or_visit_reminders:
      contact.upcoming_assessment_or_visit_reminders,
    outstanding_quote_follow_ups: contact.outstanding_quote_follow_ups,
    overdue_invoice_follow_ups: contact.overdue_invoice_follow_ups,
  };
}

function mapContactToDto(contact: ClientContact): ClientContactDto {
  return mapContactToContactApi(contact) as ClientContactDto;
}

function mapAddressesToDto(
  addresses: PropertyAddress[],
  addressCustomFieldDefinitions: CustomFieldRenderDefinition[],
): PropertyAddressDto[] {
  const isAlreadySerializedCustomFields = (
    value: PropertyAddress["custom_fields"],
  ): value is CustomFieldJsonDtoRow[] => {
    if (!Array.isArray(value)) return false;
    return value.every(
      (row) =>
        row != null && typeof row === "object" && "id" in row && "value" in row,
    );
  };

  return addresses.map((address) => ({
    id: address.id,
    title: address.title,
    short_address: address.short_address,
    street: address.street,
    city: address.city,
    province: address.province,
    is_billing: address.is_billing ?? false,
    custom_fields: isAlreadySerializedCustomFields(address.custom_fields)
      ? address.custom_fields
      : buildCustomFieldsJsonPayload(
          addressCustomFieldDefinitions,
          address.custom_fields,
        ),
  }));
}

export function buildAddDto(
  formData: ClientFormData,
  contacts: ClientContact[],
  addresses: PropertyAddress[],
  options?: {
    clientCustomFieldDefinitions?: CustomFieldRenderDefinition[];
    addressCustomFieldDefinitions?: CustomFieldRenderDefinition[];
    clientCustomFieldValues?: CustomFieldsFormMap;
  },
): AddClientDto {
  const clientCustomFieldDefinitions =
    options?.clientCustomFieldDefinitions ?? [];
  const addressCustomFieldDefinitions =
    options?.addressCustomFieldDefinitions ?? [];

  const comm = formData.communication_settings ?? {
    outstanding_quote_follow_ups: true,
    overdue_invoice_follow_ups: true,
    upcoming_assessment_or_visit_reminders: true,
    job_closure_follow_ups: true,
  };
  return {
    title: normalizeTitleToNumber(formData.title),
    first_name: formData.first_name,
    last_name: formData.last_name,
    company_name: formData.company_name,
    is_company: formData.is_company,
    is_billing: formData.is_billing,
    vat_account_number: formData.vat_account_number,
    language: formData.language ?? DEFAULT_CLIENT_LANGUAGE_KEY,
    phone_country_code: formData.phone_country_code,
    phone_national_number: formData.phone_national_number,
    email: formData.email,
    lead_source_id: normalizeLeadSourceId(formData.lead_source_id),
    job_closure_follow_ups: comm.job_closure_follow_ups,
    upcoming_assessment_or_visit_reminders:
      comm.upcoming_assessment_or_visit_reminders,
    outstanding_quote_follow_ups: comm.outstanding_quote_follow_ups,
    overdue_invoice_follow_ups: comm.overdue_invoice_follow_ups,
    contacts: mapContactsToDto(contacts),
    addresses: mapAddressesToDto(addresses, addressCustomFieldDefinitions),
    custom_fields: buildCustomFieldsJsonPayload(
      clientCustomFieldDefinitions,
      options?.clientCustomFieldValues ?? formData.custom_fields,
    ),
  };
}

export function buildEditDto(
  formData: ClientFormData,
  contacts: ClientContact[],
  addresses: PropertyAddress[],
  options?: {
    clientCustomFieldDefinitions?: CustomFieldRenderDefinition[];
    addressCustomFieldDefinitions?: CustomFieldRenderDefinition[];
    clientCustomFieldValues?: CustomFieldsFormMap;
  },
): EditClientDto {
  return {
    ...buildAddDto(formData, contacts, addresses, options),
    _method: "PUT",
  };
}

export function normalizeContactFormData(
  contact: ClientContact,
): ContactFormData {
  return {
    title: contact.title,
    first_name: contact.first_name,
    last_name: contact.last_name,
    role: contact.role,
    language: contact.language ?? DEFAULT_CLIENT_LANGUAGE_KEY,
    phone_country_code: contact.phone_country_code,
    phone_national_number: contact.phone_national_number,
    email: contact.email,
    is_billing: contact.is_billing ?? false,
    job_closure_follow_ups: contact.job_closure_follow_ups,
    upcoming_assessment_or_visit_reminders:
      contact.upcoming_assessment_or_visit_reminders,
    outstanding_quote_follow_ups: contact.outstanding_quote_follow_ups,
    overdue_invoice_follow_ups: contact.overdue_invoice_follow_ups,
  };
}

export function normalizeAddressFormData(
  address: PropertyAddress,
): AddressFormData {
  return {
    title: address.title,
    short_address: address.short_address,
    street: address.street,
    city: address.city,
    province: address.province,
  };
}

type BillingSelectable = { _localId: string; is_billing?: boolean };

/** Last item in list order marked as billing wins when normalizing duplicates. */
export function pickLastBillingLocalId(
  items: BillingSelectable[],
): string | null {
  let last: string | null = null;
  for (const item of items) {
    if (item.is_billing) last = item._localId;
  }
  return last;
}

export function enforceSingleBillingContact(
  contacts: ClientContact[],
  billingLocalId: string | null,
): ClientContact[] {
  return contacts.map((c) => ({
    ...c,
    is_billing: billingLocalId != null && c._localId === billingLocalId,
  }));
}

export function enforceSingleBillingAddress(
  addresses: PropertyAddress[],
  billingLocalId: string | null,
): PropertyAddress[] {
  return addresses.map((a) => ({
    ...a,
    is_billing: billingLocalId != null && a._localId === billingLocalId,
  }));
}

export function normalizeContactsBilling(
  contacts: ClientContact[],
): ClientContact[] {
  return enforceSingleBillingContact(
    contacts,
    pickLastBillingLocalId(contacts),
  );
}

export function normalizeAddressesBilling(
  addresses: PropertyAddress[],
): PropertyAddress[] {
  return enforceSingleBillingAddress(
    addresses,
    pickLastBillingLocalId(addresses),
  );
}
