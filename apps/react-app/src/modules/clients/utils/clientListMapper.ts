import type { ClientListItemApi, ClientContactApi, PropertyAddressApi } from "@/services/types";
import type { Contact as ContactDto } from "@/services/types";
import type { Client, Contact, PropertyDetail } from "../types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Map API status_key to badge status for client list colors. */
const STATUS_KEY_TO_BADGE: Record<number, StatusBadgeStatus> = {
  0: "inactive",  // غير نشط
  1: "active",    // نشط
  2: "pending",   // قيد الانتظار
  3: "blocked",   // محظور
};

function statusKeyToBadgeStatus(statusKey: number): StatusBadgeStatus {
  return STATUS_KEY_TO_BADGE[statusKey] ?? "active";
}

export function mapAddressContactToFormValues(api: ClientContactApi): ContactDto {
  return {
    id: api.id,
    title: api.title ?? 0,
    first_name: api.first_name,
    last_name: api.last_name,
    role: api.role,
    phone_country_code: api.phone_country_code,
    phone_national_number: api.phone_national_number,
    email: api.email ?? '',
    outstanding_quote_follow_ups: Boolean(api.outstanding_quote_follow_ups),
    overdue_invoice_follow_ups: Boolean(api.overdue_invoice_follow_ups),
    upcoming_assessment_or_visit_reminders: Boolean(api.upcoming_assessment_or_visit_reminders),
    job_closure_follow_ups: Boolean(api.job_closure_follow_ups),
  };
}

export function mapApiContactToUi(api: ClientContactApi): Contact {
  return {
    id: String(api.id),
    name: `${api.first_name} ${api.last_name}`,
    phone: `+${api.phone_country_code} ${api.phone_national_number}`,
  };
}

export function mapApiPropertyToUi(api: PropertyAddressApi): PropertyDetail {
  return {
    id: String(api.id),
    title: api.title,
    short_address: api.short_address ?? '',
    street_1: api.street,
    city: api.city,
    province: api.province,
    tags: [],
    createdAt: (api as any).created_at ?? '',
  };
}

export function mapClientListItemToClient(item: ClientListItemApi): Client {
  const name = [item.first_name, item.last_name].filter(Boolean).join(" ") || "—";
  return {
    id: String(item.id),
    name,
    subtitle: item.company_name ?? undefined,
    status: statusKeyToBadgeStatus(item.status_key),
    statusKey: item.status_key,
    statusLabel: item.status_value?.trim() || "—",
    lastActiveAt: item.created_at ?? '',
    addressCount: item.number_of_addresses,
  };
}
