import type { InvoiceClientJob } from "@/modules/invoices/types/invoice-selectable-job";

function parsePositiveInt(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

/** Aligns GET `…/invoices/jobs` rows with the nested `address.id` API shape. */
export function normalizeInvoiceClientJob(job: InvoiceClientJob): InvoiceClientJob {
  const addressId =
    parsePositiveInt(job.address?.id) ?? parsePositiveInt(job.address_id);

  return {
    ...job,
    ...(addressId != null ? { address_id: addressId } : {}),
    visits: Array.isArray(job.visits) ? job.visits : undefined,
  };
}

export function normalizeInvoiceClientJobs(
  jobs: InvoiceClientJob[],
): InvoiceClientJob[] {
  return jobs.map(normalizeInvoiceClientJob);
}
