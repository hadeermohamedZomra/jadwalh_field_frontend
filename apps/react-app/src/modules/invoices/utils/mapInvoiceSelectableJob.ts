import type {
  InvoiceJobBillingType,
  InvoiceSelectableJob,
  InvoiceSelectableJobPendingVisit,
} from "@/modules/invoices/types/invoice-selectable-job";
import { resolveJobStatus } from "@/modules/requests/service-request-status";
import { visitBadgeStatus } from "@/modules/CommonTabs/visitsTab/visitListUtils";
import { VisitsStatusEnum } from "@/modules/jobs/jobs-list-filters";

function pickString(raw: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const v = raw[key];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

function pickNum(raw: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number.parseFloat(v.replace(/,/g, ""));
      if (Number.isFinite(n)) return n;
    }
  }
  return fallback;
}

function pickBool(raw: Record<string, unknown>, keys: string[]): boolean {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "boolean") return v;
    if (v === 1 || v === "1" || v === "true") return true;
    if (v === 0 || v === "0" || v === "false") return false;
  }
  return false;
}

function parseBillingType(raw: Record<string, unknown>): InvoiceJobBillingType {
  const key = pickNum(raw, ["billing_type_key", "billing_option_key"], -1);
  const label = pickString(raw, [
    "billing_type",
    "billing_type_value",
    "billing_option",
    "billing_option_value",
  ]).toLowerCase();

  if (key === 1 || label.includes("visit")) return "visit_based";
  if (key === 2 || label.includes("fixed")) return "fixed_price";
  return "unknown";
}

function buildAddressLine(raw: Record<string, unknown>): string {
  const address = raw.address ?? raw.property ?? raw.service_address;
  if (typeof address === "string") return address.trim();
  if (address != null && typeof address === "object") {
    const a = address as Record<string, unknown>;
    const parts = [a.city, a.province, a.street, a.short_address]
      .map((x) => (x != null ? String(x).trim() : ""))
      .filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  const parts = [raw.city, raw.province, raw.street, raw.short_address]
    .map((x) => (x != null ? String(x).trim() : ""))
    .filter(Boolean);
  return parts.join(", ");
}

function mapPendingVisit(raw: unknown): InvoiceSelectableJobPendingVisit | null {
  if (raw == null || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = pickNum(o, ["id", "visit_id"], 0);
  if (id <= 0) return null;
  const statusKey = pickNum(o, ["status_key", "visit_status_key"], 0) || undefined;
  const statusLabel =
    pickString(o, ["status_value", "status_label", "status"]) || undefined;
  const scheduledDate =
    pickString(o, [
      "scheduled_date",
      "visit_date",
      "start_date",
      "date",
    ]) || null;
  const completedDate =
    pickString(o, [
      "completed_date",
      "completed_at",
      "completed_on",
      "finished_date",
    ]) || null;
  const productsCount = pickNum(
    o,
    ["products_count", "line_items_count", "items_count"],
    -1,
  );
  let hasLineItems: boolean | undefined;
  if (pickBool(o, ["has_line_items", "has_products", "has_products_services"])) {
    hasLineItems = true;
  } else if (productsCount === 0) {
    hasLineItems = false;
  } else if (productsCount > 0) {
    hasLineItems = true;
  }
  const subtotal = pickNum(o, ["subtotal", "total", "amount", "line_total"], 0);
  if (hasLineItems == null && subtotal > 0) {
    hasLineItems = true;
  }

  return {
    id,
    statusKey,
    statusLabel,
    status: visitBadgeStatus(statusKey),
    date: scheduledDate,
    scheduledDate,
    completedDate,
    hasLineItems,
    isCompleted:
      pickBool(o, ["is_completed", "completed"]) ||
      statusKey === VisitsStatusEnum.Completed,
    isInvoiced: pickBool(o, ["is_invoiced", "invoiced"]),
    subtotal: subtotal || null,
  };
}

function mapSelectableVisits(raw: unknown): InvoiceSelectableJobPendingVisit[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => mapPendingVisit(item))
    .filter((visit): visit is InvoiceSelectableJobPendingVisit => visit != null);
}

export function mapApiRowToInvoiceSelectableJob(
  raw: unknown,
): InvoiceSelectableJob | null {
  if (raw == null || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = pickNum(row, ["id", "job_id"], 0);
  if (id <= 0) return null;

  const jobNumberRaw = pickString(row, [
    "job_number",
    "number",
    "job_id_display",
    "reference",
  ]);
  const jobNumber = jobNumberRaw.replace(/^#+\s*/, "") || String(id);

  const subtotal = pickNum(row, [
    "subtotal",
    "total",
    "job_total",
    "grand_total",
    "total_cost",
  ]);
  const uninvoicedRaw = pickNum(row, [
    "uninvoiced",
    "uninvoiced_amount",
    "remaining_amount",
    "balance",
  ]);
  const uninvoiced =
    uninvoicedRaw > 0
      ? uninvoicedRaw
      : Math.max(0, subtotal - pickNum(row, ["invoiced_amount", "invoiced_total"]));

  const statusValue =
    pickString(row, ["status_value", "status_label", "status"]) || undefined;
  const resolvedStatus = resolveJobStatus({
    status_key: pickNum(row, ["status_key", "job_status_key"], 0) || undefined,
    status_value: statusValue,
  });

  return {
    id,
    jobNumber,
    title: pickString(row, ["title", "name", "job_title"]) || `#${jobNumber}`,
    statusKey: resolvedStatus.statusKey,
    statusLabel: resolvedStatus.statusLabel,
    status: resolvedStatus.status,
    addressLine: buildAddressLine(row),
    subtotal,
    uninvoiced,
    isOpen: pickBool(row, ["is_open", "open", "is_open_job"]),
    isRecurring: pickBool(row, [
      "is_recurring",
      "recurring",
      "is_recurring_job",
    ]),
    billingType: parseBillingType(row),
    clientId: pickNum(row, ["client_id", "customer_id"], 0) || undefined,
    addressId:
      pickNum(row, ["address_id", "property_id", "property_address_id"], 0) ||
      undefined,
    completedVisitsCount:
      pickNum(row, ["completed_visits_count", "completed_visits"], 0) ||
      undefined,
    notInvoicedCompletedVisitsCount:
      pickNum(row, [
        "not_invoiced_visits_count",
        "not_invoiced_completed_visits",
        "uninvoiced_visits_count",
      ], 0) || undefined,
    pendingVisit: mapPendingVisit(
      row.pending_visit ?? row.next_visit ?? row.first_not_completed_visit,
    ),
    selectableVisits: mapSelectableVisits(
      row.selectable_visits ??
        row.not_invoiced_visits ??
        row.visits_to_invoice,
    ),
  };
}

export function extractInvoiceSelectableJobs(body: unknown): InvoiceSelectableJob[] {
  const collected: InvoiceSelectableJob[] = [];

  const walk = (value: unknown): void => {
    if (value == null) return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value === "object") {
      const mapped = mapApiRowToInvoiceSelectableJob(value);
      if (mapped) {
        collected.push(mapped);
        return;
      }
      const o = value as Record<string, unknown>;
      for (const key of ["jobs", "data", "items", "rows"]) {
        if (key in o) walk(o[key]);
      }
    }
  };

  walk(body);

  const byId = new Map<number, InvoiceSelectableJob>();
  for (const job of collected) {
    byId.set(job.id, job);
  }
  return [...byId.values()];
}
