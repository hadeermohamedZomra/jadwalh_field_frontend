import { useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "@/lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
} from "@/modules/invoices/types/invoice-selectable-job";
import { filterJobsForInvoiceSelectionModal } from "@/modules/invoices/utils/invoiceJobSelection";
import { normalizeInvoiceClientJobs } from "@/modules/invoices/utils/normalizeInvoiceClientJob";
import { mapInvoiceLineItemsApiResponseToServiceItems } from "@/modules/invoices/utils/invoiceJobProducts";
import type { ProductServiceItem } from "@/modules/requests/components/types";

const invoicesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/invoices`;

export type FetchInvoiceClientJobsOptions = {
  /** When opening from job view — passed as `job_id` query param. */
  jobId?: number;
};

export type InvoiceLineItemsSelection = {
  job_id: number;
  visit_ids?: number[];
};

export type InvoiceJobsWithVisitsPayload = InvoiceLineItemsSelection;

export type InvoiceLineItemsRequest = {
  client_id: number;
  selections: InvoiceLineItemsSelection[];
};

export type FetchInvoiceSelectedJobsProductsOptions = {
  clientId?: number;
};

function groupJobsWithVisits(
  entries: Array<{ jobId: number; visitId?: number | null }>,
): InvoiceLineItemsSelection[] {
  const grouped = new Map<number, Set<number>>();
  const order: number[] = [];

  for (const { jobId, visitId } of entries) {
    if (!grouped.has(jobId)) {
      grouped.set(jobId, new Set());
      order.push(jobId);
    }
    if (visitId != null && visitId > 0) {
      grouped.get(jobId)!.add(visitId);
    }
  }

  return order.map((jobId) => {
    const visitIds = [...(grouped.get(jobId) ?? [])];
    if (visitIds.length === 0) {
      return { job_id: jobId };
    }
    return { job_id: jobId, visit_ids: visitIds };
  });
}

/** Groups modal selections into POST `…/invoices/line-items` payload rows. */
export function buildInvoiceLineItemsSelectionsPayload(
  jobs: InvoiceClientJobSelection[],
): InvoiceLineItemsSelection[] {
  return groupJobsWithVisits(
    jobs.map((job) => ({
      jobId: job.id,
      visitId: job.selectedVisit?.id,
    })),
  );
}

/** POST/PUT invoice `jobs_with_visits` from linked job rows on the form. */
export function buildJobsWithVisitsFromLinkedJobs(
  links: Array<{ id: number; visitId?: number | null }>,
): InvoiceJobsWithVisitsPayload[] | null {
  if (links.length === 0) return null;
  return groupJobsWithVisits(
    links.map((link) => ({
      jobId: link.id,
      visitId: link.visitId,
    })),
  );
}

/**
 * Invoice save payload — every checked/expanded job, with `visit_ids` when visits
 * were selected for invoicing.
 */
export function buildJobsWithVisitsFromDisplayAndSelections(
  displayJobs: InvoiceClientJob[],
  invoiceSelections: InvoiceClientJobSelection[],
): InvoiceJobsWithVisitsPayload[] | null {
  if (displayJobs.length === 0) return null;

  const visitIdsByJob = new Map<number, number[]>();
  for (const selection of invoiceSelections) {
    const visitId = selection.selectedVisit?.id;
    if (visitId == null || visitId <= 0) continue;
    const list = visitIdsByJob.get(selection.id) ?? [];
    if (!list.includes(visitId)) list.push(visitId);
    visitIdsByJob.set(selection.id, list);
  }

  return displayJobs.map((job) => {
    const visitIds = visitIdsByJob.get(job.id);
    if (visitIds?.length) {
      return { job_id: job.id, visit_ids: visitIds };
    }
    return { job_id: job.id };
  });
}

function unwrapClientJobsResponse(body: unknown): InvoiceClientJob[] {
  if (Array.isArray(body)) return body as InvoiceClientJob[];
  if (body != null && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: InvoiceClientJob[] }).data;
  }
  return [];
}

/** POST `…/member/invoices/line-items` — line items for selected jobs / visits. */
export async function fetchInvoiceSelectedJobsProducts(
  jobs: InvoiceClientJobSelection[],
  options?: FetchInvoiceSelectedJobsProductsOptions,
): Promise<ProductServiceItem[]> {
  if (jobs.length === 0) return [];

  const clientId = options?.clientId;
  if (clientId == null || clientId <= 0) return [];

  const payload: InvoiceLineItemsRequest = {
    client_id: clientId,
    selections: buildInvoiceLineItemsSelectionsPayload(jobs),
  };

  const { data } = await instance.post<unknown>(
    `${invoicesListUrl()}/line-items`,
    payload,
    { headers: { Accept: "application/json" } },
  );

  return mapInvoiceLineItemsApiResponseToServiceItems(data).sort((a, b) =>
    (a.serviceDate ?? "").localeCompare(b.serviceDate ?? ""),
  );
}

/** GET `…/member/invoices/jobs?client_id=&job_id=` */
export async function fetchInvoiceClientJobs(
  clientId: number,
  options?: FetchInvoiceClientJobsOptions,
): Promise<InvoiceClientJob[]> {
  const params = new URLSearchParams();
  params.set("client_id", String(clientId));
  if (options?.jobId != null && Number.isFinite(options.jobId) && options.jobId > 0) {
    params.set("job_id", String(options.jobId));
  }

  const { data } = await instance.get<unknown>(
    `${invoicesListUrl()}/jobs?${params.toString()}`,
    { headers: { Accept: "application/json" } },
  );
  return normalizeInvoiceClientJobs(unwrapClientJobsResponse(data));
}

export function useInvoiceClientJobs(
  clientId: number | null | undefined,
  options?: { enabled?: boolean; jobId?: number },
) {
  const enabled =
    options?.enabled !== false &&
    clientId != null &&
    Number.isFinite(clientId) &&
    clientId > 0;

  return useQuery({
    queryKey: ["invoices", "jobs", clientId, options?.jobId ?? null],
    queryFn: async () => {
      const jobs = await fetchInvoiceClientJobs(clientId!, {
        jobId: options?.jobId,
      });
      return filterJobsForInvoiceSelectionModal(jobs);
    },
    enabled,
  });
}
