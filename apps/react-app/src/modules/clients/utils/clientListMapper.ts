import type {
  ClientContactApi,
  ClientCustomFieldViewOption,
  ClientCustomFieldViewRow,
  ClientDetailApi,
  ClientViewApi,
  ClientListItemApi,
  Contact as ContactPayload,
  CustomFieldJsonValue,
  NoteApi,
  PropertyAddressApi,
  PropertyAddressViewApi,
} from "@/services/types";
import { resolveClientLanguageKey } from "./clientLanguage";
import { mapNoteApiRelatedLinks } from "@/modules/requests/components/note/noteRelatedLinks";
import { parseInvoiceAmount } from "@/services/invoice-service";
import type {
  Client,
  ClientDetail,
  ClientTag,
  Contact,
  Note,
  PropertyDetail,
} from "../types";
import type { Contact as ContactDto } from "@/services/types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Map API status_key to badge: Lead=0, Active=1, Blocked=2 */
const STATUS_KEY_TO_BADGE: Record<number, StatusBadgeStatus> = {
  0: "pending", // عميل محتمل (Lead)
  1: "active", // نشط (Active)
  2: "blocked", // محظور (Blocked)
};

function parseClientStatusKey(raw: unknown): number | undefined {
  if (raw == null) return undefined;
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string") {
    const t = raw.trim();
    if (t === "") return undefined;
    if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  }
  return undefined;
}

/** Archived: English "archiv…" or Arabic مؤرشف (must run before numeric `status_key` — API may send wrong key). */
function isArchivedStatusLabel(value?: string | null): boolean {
  const raw = (value ?? "").trim();
  if (!raw) return false;
  if (raw.toLowerCase().includes("archiv")) return true;
  return raw.includes("مؤرشف");
}

/** When `status_key` is missing or unknown, infer from localized labels. */
function inferClientBadgeFromLabel(value?: string | null): StatusBadgeStatus | undefined {
  const s = (value ?? "").trim().toLowerCase();
  if (!s) return undefined;
  if (isArchivedStatusLabel(value)) return "archived";
  if (s.includes("block") || s.includes("محظور")) return "blocked";
  if (
    s.includes("lead") ||
    s.includes("pending") ||
    s.includes("prospect") ||
    s.includes("محتمل")
  ) {
    return "pending";
  }
  if (s.includes("active") || s.includes("client") || s.includes("نشط")) {
    return "active";
  }
  return undefined;
}

/**
 * Maps API `status_key` / `status_value` to `StatusBadge` keys (same as client list).
 * Accepts string keys from JSON; infers from `status_value` when the key is absent.
 */
export function clientBadgeStatus(
  statusKey: unknown,
  statusValue?: string | null,
): StatusBadgeStatus {
  if (isArchivedStatusLabel(statusValue)) {
    return "archived";
  }
  const key = parseClientStatusKey(statusKey);
  if (key === 0 || key === 1 || key === 2) {
    return STATUS_KEY_TO_BADGE[key];
  }
  const inferred = inferClientBadgeFromLabel(statusValue);
  if (inferred) return inferred;
  return "active";
}

export function mapAddressContactToFormValues(api: ClientContactApi): ContactDto {
  return {
    id: api.id,
    title: api.title_key ?? 0,
    first_name: api.first_name,
    last_name: api.last_name,
    role: api.role,
    is_billing: Boolean(api.is_billing),
    language: resolveClientLanguageKey(api),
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
    name: `${api.first_name ? api.first_name : ''} ${api.last_name ? api.last_name : ''}`,
    phone: `${api.phone_country_code ? api.phone_country_code : ''} ${api.phone_national_number ? api.phone_national_number : ''}`,
    title: api.title_key !== 0 ? api.title_value : undefined,
    email: api.email ?? '',
  };
}

export function mapApiPropertyToUi(
  api: PropertyAddressApi | PropertyAddressViewApi,
): PropertyDetail {
  const apiClient = (api as PropertyAddressViewApi).client ?? api.client;
  const client = apiClient
    ? {
        id: String(apiClient.id),
        name: [apiClient.first_name, apiClient.last_name].filter(Boolean).join(" "),
        company:
          "company_name" in apiClient && typeof apiClient.company_name === "string"
            ? apiClient.company_name
            : "",
        tags: [],
        created_at:
          "created_at" in apiClient && typeof apiClient.created_at === "string"
            ? apiClient.created_at
            : "",
        statusKey: apiClient.status_key ?? 0,
        statusLabel: apiClient.status_value?.trim() || "—",
        status: clientBadgeStatus(apiClient.status_key, apiClient.status_value),
        phone_country_code:
          "phone_country_code" in apiClient &&
          typeof apiClient.phone_country_code === "string"
            ? apiClient.phone_country_code
            : "",
        phone_national_number:
          "phone_national_number" in apiClient &&
          typeof apiClient.phone_national_number === "string"
            ? apiClient.phone_national_number
            : "",
        email:
          "email" in apiClient && typeof apiClient.email === "string"
            ? apiClient.email
            : "",
        title_value: apiClient.title_value ?? "",
        title_key: apiClient.title_key ?? 0,
      }
    : undefined;

  return {
    id: String(api.id),
    title: api.title,
    short_address: api.short_address ?? '',
    street_1: api.street,
    city: api.city,
    province: api.province,
    is_billing: Boolean(api.is_billing),
    tags: [],
    createdAt: (api as any).created_at ?? '',
    client,
  };
}

/** List rows may use snake_case, camelCase, or dedicated "last activity" keys depending on API version. */
function lastActiveFromListItem(item: ClientListItemApi): string {
  const row = item as ClientListItemApi & Record<string, unknown>;
  const candidates = [
    row.created_at,
    row.createdAt,
    row.last_active_at,
    row.lastActiveAt,
    row.updated_at,
    row.updatedAt,
  ];
  for (const c of candidates) {
    if (c != null && String(c).trim() !== "") return String(c).trim();
  }
  return "";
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
    lastActiveAt: lastActiveFromListItem(item),
    addressCount: item.number_of_addresses,
    title_value: item.title_value ?? '',
    title_key: item.title_key ?? 0,
  };
}

/**
 * Maps client tag payloads from view/detail APIs. Handles:
 * - `TagApi`-like objects (`id` + `name`), snake_case (`tag_name`, `tag_id`), and `label` / `title`
 * - Legacy string arrays
 * - Laravel-style `{ data: [...] }` wrapping
 */
export function mapApiTagsToClientTags(tags: unknown): ClientTag[] {
  if (tags == null) return [];

  let list: unknown[] = [];
  if (Array.isArray(tags)) {
    list = tags;
  } else if (typeof tags === "object") {
    const o = tags as Record<string, unknown>;
    if (Array.isArray(o.data)) {
      list = o.data;
    } else if (
      o.id != null ||
      o.name != null ||
      o.tag_name != null ||
      o.tag_id != null
    ) {
      list = [tags];
    } else {
      return [];
    }
  } else {
    return [];
  }

  if (list.length === 0) return [];

  const first = list[0];
  if (typeof first === "string") {
    return (list as string[]).map((label, i) => ({ id: String(i), label }));
  }

  return list.map((item, i) => {
    if (item == null) return { id: String(i), label: "" };
    if (typeof item === "string") return { id: String(i), label: item };
    if (typeof item !== "object") {
      return { id: String(i), label: String(item) };
    }
    const t = item as Record<string, unknown>;
    const idRaw = t.id ?? t.tag_id;
    const id = idRaw != null ? String(idRaw) : String(i);
    const labelRaw = t.name ?? t.tag_name ?? t.label ?? t.title ?? t.value;
    const label =
      typeof labelRaw === "string"
        ? labelRaw
        : labelRaw != null
          ? String(labelRaw)
          : "";
    return { id, label };
  });
}

export function parseClientCustomFieldViewRows(
  raw: unknown,
): ClientCustomFieldViewRow[] {
  if (!Array.isArray(raw)) return [];
  const out: ClientCustomFieldViewRow[] = [];
  for (const item of raw) {
    if (item == null || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (typeof r.title !== "string" || typeof r.type_key !== "string") continue;
    const idNum = typeof r.id === "number" ? r.id : Number(r.id);
    if (!Number.isFinite(idNum)) continue;
    const options: ClientCustomFieldViewOption[] = [];
    if (Array.isArray(r.options)) {
      for (const op of r.options) {
        if (op == null || typeof op !== "object") continue;
        const o = op as Record<string, unknown>;
        const oid = typeof o.id === "number" ? o.id : Number(o.id);
        if (!Number.isFinite(oid)) continue;
        const val = o.value;
        options.push({
          id: oid,
          value: val == null ? null : String(val),
          is_default: Boolean(o.is_default),
        });
      }
    }
    const value = (r.value ?? null) as CustomFieldJsonValue;
    out.push({
      id: idNum,
      title: r.title,
      type_key: r.type_key,
      default_value:
        r.default_value === undefined
          ? undefined
          : (r.default_value as CustomFieldJsonValue | null),
      options,
      value,
    });
  }
  return out;
}

export function mapClientDetailApiToClientDetail(api: ClientDetailApi): ClientDetail {
  return {
    id: String(api.id),
    name: [api.first_name, api.last_name].filter(Boolean).join(" "),
    company: api.company_name ?? '',
    tags: mapApiTagsToClientTags(api.tags),
    created_at: api.created_at ?? '',
    statusKey: api.status_key ?? 0,
    statusLabel: api.status_value?.trim() || "—",
    status: clientBadgeStatus(api.status_key, api.status_value),
    phone_country_code: api.phone_country_code,
    phone_national_number: api.phone_national_number,
    email: api.email ?? '',
    title_value: api.title_value ?? '',
    title_key: api.title_key ?? 0,
    custom_fields: parseClientCustomFieldViewRows(api.custom_fields),
  };
}

export function mapClientViewApiToClientDetail(api: ClientViewApi): ClientDetail {
  return {
    id: String(api.id),
    name: [api.first_name, api.last_name].filter(Boolean).join(" "),
    company: api.company_name ?? '',
    tags: mapApiTagsToClientTags(api.tags),
    created_at: api.created_at ?? '',
    title_value: api.title_value ?? '',
    title_key: api.title_key ?? 0,
    statusKey: api.status_key ?? 0,
    statusLabel: api.status_value ?? '',
    status: clientBadgeStatus(api.status_key, api.status_value),
    phone_country_code: api.phone_country_code,
    phone_national_number: api.phone_national_number,
    email: api.email ?? '',
    custom_fields: parseClientCustomFieldViewRows(api.custom_fields),
    balance: parseInvoiceAmount(api.balance),
    lifetime_value: parseInvoiceAmount(
      api.lifetime_value ??
        (api as unknown as Record<string, unknown>).lifetimeValue,
    ),
  };
}

export function mapClientContactApiToContact(c: ClientContactApi): Contact {
  return {
    id: String(c.id),
    name: [c.first_name, c.last_name].filter(Boolean).join(" "),
    phone: `+${c.phone_country_code}${c.phone_national_number}`,
    email: c.email ?? '',
  };
}

export function mapClientContactApiToPayload(c: ClientContactApi): ContactPayload {
  return {
    id: c.id,
    title: c.title_key ?? c.title ?? 0,
    first_name: c.first_name,
    last_name: c.last_name,
    role: c.role ?? '',
    language: resolveClientLanguageKey(c),
    phone_country_code: c.phone_country_code,
    phone_national_number: c.phone_national_number,
    email: c.email ?? '',
    is_billing: Boolean(c.is_billing),
    outstanding_quote_follow_ups: Boolean(c.outstanding_quote_follow_ups),
    overdue_invoice_follow_ups: Boolean(c.overdue_invoice_follow_ups),
    upcoming_assessment_or_visit_reminders: Boolean(c.upcoming_assessment_or_visit_reminders),
    job_closure_follow_ups: Boolean(c.job_closure_follow_ups),
  };
}

export function mapNoteApiToNote(n: NoteApi): Note {
  const attachments = (n.attachments ?? n.images ?? []).map((img) => ({
    id: String(img.id ?? ''),
    url: img.url ?? '',
    name: img.name ?? '',
    size: img.size,
  }));

  return {
    id: String(n.id),
    authorFirstName: n.created_by.first_name,
    authorLastName: n.created_by.last_name,
    authorAvatar: n.created_by.image_url ?? undefined,
    createdAt: n.created_at,
    content: n.details,
    attachments,
    images: attachments,
    related_links: mapNoteApiRelatedLinks(n.related_links),
  };
}
