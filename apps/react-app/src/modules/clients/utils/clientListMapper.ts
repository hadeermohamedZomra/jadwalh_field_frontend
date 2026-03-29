import type { ClientContactApi, ClientDetailApi, ClientViewApi, ClientListItemApi, Contact as ContactPayload, NoteApi, PropertyAddressApi } from "@/services/types";
import { mapNoteApiRelatedLinks } from "@/modules/requests/components/note/noteRelatedLinks";
import type { Client, ClientDetail, Contact, Note,PropertyDetail } from "../types";
import type { Contact as ContactDto } from "@/services/types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Map API status_key to badge: Lead=0, Active=1, Blocked=2 */
const STATUS_KEY_TO_BADGE: Record<number, StatusBadgeStatus> = {
  0: "pending",   // عميل محتمل (Lead)
  1: "active",    // نشط (Active)
  2: "blocked",   // محظور (Blocked)
};

function clientBadgeStatus(
  statusKey: number,
  statusValue?: string | null,
): StatusBadgeStatus {
  const v = (statusValue ?? "").toLowerCase();
  if (v.includes("archiv")) {
    return "archived";
  }
  return STATUS_KEY_TO_BADGE[statusKey] ?? "active";
}

export function mapAddressContactToFormValues(api: ClientContactApi): ContactDto {
  return {
    id: api.id,
    title: api.title_key ?? 0,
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
    phone: `${api.phone_country_code}${api.phone_national_number}`,
    title: api.title_key !== 0 ? api.title_value : undefined,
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
    status: clientBadgeStatus(item.status_key, item.status_value),
    statusKey: item.status_key,
    statusLabel: item.status_value?.trim() || "—",
    lastActiveAt: item.created_at ?? '',
    addressCount: item.number_of_addresses,
  };
}

export function mapClientDetailApiToClientDetail(api: ClientDetailApi): ClientDetail {
  return {
    id: String(api.id),
    name: [api.first_name, api.last_name].filter(Boolean).join(" "),
    company: api.company_name ?? '',
    tags: (api.tags ?? []).map((t) => ({ id: String(t.id), label: t.name })),
    created_at: api.created_at ?? '',
  };
}

export function mapClientViewApiToClientDetail(api: ClientViewApi): ClientDetail {
  return {
    id: String(api.id),
    name: [api.first_name, api.last_name].filter(Boolean).join(" "),
    company: api.company_name ?? '',
    tags: (api.tags ?? []).map((label, i) => ({ id: String(i), label })),
    created_at: api.created_at ?? '',
  };
}

export function mapClientContactApiToContact(c: ClientContactApi): Contact {
  return {
    id: String(c.id),
    name: [c.first_name, c.last_name].filter(Boolean).join(" "),
    phone: `+${c.phone_country_code}${c.phone_national_number}`,
  };
}

export function mapClientContactApiToPayload(c: ClientContactApi): ContactPayload {
  return {
    id: c.id,
    title: c.title_key ?? c.title ?? 0,
    first_name: c.first_name,
    last_name: c.last_name,
    role: c.role ?? '',
    phone_country_code: c.phone_country_code,
    phone_national_number: c.phone_national_number,
    email: c.email ?? '',
    outstanding_quote_follow_ups: Boolean(c.outstanding_quote_follow_ups),
    overdue_invoice_follow_ups: Boolean(c.overdue_invoice_follow_ups),
    upcoming_assessment_or_visit_reminders: Boolean(c.upcoming_assessment_or_visit_reminders),
    job_closure_follow_ups: Boolean(c.job_closure_follow_ups),
  };
}

export function mapNoteApiToNote(n: NoteApi): Note {
  return {
    id: String(n.id),
    authorFirstName: n.created_by.first_name,
    authorLastName: n.created_by.last_name,
    authorAvatar: n.created_by.image_url ?? undefined,
    createdAt: n.created_at,
    content: n.details,
    images: n.attachments?.map((img) => ({ id: String(img.id ?? ''), url: img.url ?? '', name: img.name ?? '', size: img.size })),
    related_links: mapNoteApiRelatedLinks(n.related_links),
  };
}
