import type {
  InvoiceClientJob,
  InvoiceClientJobVisit,
} from "@/modules/invoices/types/invoice-selectable-job";

function parsePositiveInt(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

function parseApiInt(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.trunc(n);
}

function parseApiAmount(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function normalizeInvoiceClientJobVisit(
  visit: InvoiceClientJobVisit,
): InvoiceClientJobVisit {
  const raw = visit as InvoiceClientJobVisit & Record<string, unknown>;
  const total = parseApiAmount(visit.total);
  const lineItemsCount = parseApiInt(
    raw.line_items_count ?? raw.lineItemsCount ?? raw.products_count ?? raw.productsCount,
  );
  return {
    ...visit,
    ...(total != null ? { total } : {}),
    ...(lineItemsCount != null ? { line_items_count: lineItemsCount } : {}),
  };
}

/** Aligns GET `…/invoices/jobs` rows with the nested `address.id` API shape. */
export function normalizeInvoiceClientJob(job: InvoiceClientJob): InvoiceClientJob {
  const raw = job as InvoiceClientJob & Record<string, unknown>;
  const addressId =
    parsePositiveInt(job.address?.id) ?? parsePositiveInt(job.address_id);

  const typeKey = parseApiInt(raw.type_key ?? raw.job_type_key ?? raw.typeKey);
  const billingTypeKey = parseApiInt(
    raw.billing_type_key ?? raw.billingTypeKey,
  );
  const total = parseApiAmount(raw.total ?? raw.subtotal ?? raw.job_total);
  const unInvoiced = parseApiAmount(
    raw.un_invoiced ?? raw.uninvoiced ?? raw.un_invoiced_amount,
  );
  const typeValue =
    raw.type_value != null
      ? String(raw.type_value).trim()
      : raw.type_value ?? null;

  return {
    ...job,
    ...(typeKey != null ? { type_key: typeKey } : {}),
    ...(typeValue ? { type_value: typeValue } : {}),
    ...(billingTypeKey != null ? { billing_type_key: billingTypeKey } : {}),
    ...(total != null ? { total } : {}),
    ...(unInvoiced != null ? { un_invoiced: unInvoiced } : {}),
    ...(addressId != null ? { address_id: addressId } : {}),
    visits: Array.isArray(job.visits)
      ? job.visits.map(normalizeInvoiceClientJobVisit)
      : undefined,
  };
}

export function normalizeInvoiceClientJobs(
  jobs: InvoiceClientJob[],
): InvoiceClientJob[] {
  return jobs.map(normalizeInvoiceClientJob);
}
