import { useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "@/lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
} from "@/modules/invoices/types/invoice-selectable-job";
import { filterJobsForInvoiceSelectionModal } from "@/modules/invoices/utils/invoiceJobSelection";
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

export type InvoiceLineItemsRequest = {
  client_id: number;
  selections: InvoiceLineItemsSelection[];
};

export type FetchInvoiceSelectedJobsProductsOptions = {
  clientId?: number;
};

function unwrapClientJobsResponse(body: unknown): InvoiceClientJob[] {
  if (Array.isArray(body)) return body as InvoiceClientJob[];
  if (body != null && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: InvoiceClientJob[] }).data;
  }
  return [];
}

/** Groups modal selections into POST `…/invoices/line-items` payload rows. */
export function buildInvoiceLineItemsSelectionsPayload(
  jobs: InvoiceClientJobSelection[],
): InvoiceLineItemsSelection[] {
  const grouped = new Map<number, Set<number>>();

  for (const job of jobs) {
    const visitId = job.selectedVisit?.id;
    if (visitId != null && visitId > 0) {
      const visitIds = grouped.get(job.id) ?? new Set<number>();
      visitIds.add(visitId);
      grouped.set(job.id, visitIds);
      continue;
    }
    if (!grouped.has(job.id)) {
      grouped.set(job.id, new Set());
    }
  }

  return [...grouped.entries()].map(([jobId, visitIds]) => {
    const ids = [...visitIds];
    if (ids.length === 0) {
      return { job_id: jobId };
    }
    return { job_id: jobId, visit_ids: ids };
  });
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
  return unwrapClientJobsResponse(data);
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
