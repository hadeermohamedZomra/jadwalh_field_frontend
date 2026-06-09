import { useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "@/lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
} from "@/modules/invoices/types/invoice-selectable-job";
import { filterJobsForInvoiceSelectionModal } from "@/modules/invoices/utils/invoiceJobSelection";
import {
  buildVisitPlaceholderInvoiceLine,
  mapJobProductsToInvoiceServiceItems,
  visitServiceDateFromSelection,
} from "@/modules/invoices/utils/invoiceJobProducts";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { parseJobProductsServicesBody } from "@/services/jobs-service";

const invoicesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/invoices`;

export type FetchInvoiceClientJobsOptions = {
  /** When opening from job view — passed as `job_id` query param. */
  jobId?: number;
};

export type InvoiceSelectedJobProductsRequestItem = {
  job_id: number;
  visit_id?: number;
  visits?: number[];
};

export type FetchInvoiceSelectedJobsProductsOptions = {
  clientId?: number;
  formatVisitProductTitle?: (serviceDate: string) => string;
};

function unwrapClientJobsResponse(body: unknown): InvoiceClientJob[] {
  if (Array.isArray(body)) return body as InvoiceClientJob[];
  if (body != null && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: InvoiceClientJob[] }).data;
  }
  return [];
}

function pickPositiveInt(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number.parseInt(value, 10)
        : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function buildInvoiceSelectedJobsProductsPayload(
  jobs: InvoiceClientJobSelection[],
): InvoiceSelectedJobProductsRequestItem[] {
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
    const visits = [...visitIds];
    if (visits.length === 0) {
      return { job_id: jobId };
    }
    if (visits.length === 1) {
      return { job_id: jobId, visit_id: visits[0], visits };
    }
    return { job_id: jobId, visits };
  });
}

type ParsedJobProductsGroup = {
  jobId: number;
  visitId?: number;
  products: ReturnType<typeof parseJobProductsServicesBody>;
};

function parseJobProductsGroup(raw: unknown): ParsedJobProductsGroup[] {
  if (raw == null || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  const jobId = pickPositiveInt(o.job_id ?? o.jobId ?? o.id);
  if (jobId == null) return [];

  const visitsRaw = o.visits;
  if (Array.isArray(visitsRaw) && visitsRaw.length > 0) {
    const nested: ParsedJobProductsGroup[] = [];
    for (const visitEntry of visitsRaw) {
      if (visitEntry == null) continue;
      if (typeof visitEntry === "number" || typeof visitEntry === "string") {
        const visitId = pickPositiveInt(visitEntry);
        if (visitId != null) {
          nested.push({ jobId, visitId, products: [] });
        }
        continue;
      }
      if (typeof visitEntry === "object") {
        const visitObj = visitEntry as Record<string, unknown>;
        const visitId = pickPositiveInt(
          visitObj.id ?? visitObj.visit_id ?? visitObj.visitId,
        );
        if (visitId == null) continue;
        const productsBody =
          visitObj.products ??
          visitObj.items ??
          visitObj.line_items ??
          visitObj.products_services ??
          visitObj.data;
        nested.push({
          jobId,
          visitId,
          products: parseJobProductsServicesBody(productsBody ?? visitEntry),
        });
      }
    }
    if (nested.length > 0) return nested;
  }

  const visitId = pickPositiveInt(o.visit_id ?? o.visitId);
  const productsBody =
    o.products ??
    o.items ??
    o.line_items ??
    o.products_services ??
    o.data ??
    raw;
  return [
    {
      jobId,
      visitId,
      products: parseJobProductsServicesBody(productsBody),
    },
  ];
}

function selectionKey(jobId: number, visitId?: number): string {
  return visitId != null && visitId > 0 ? `${jobId}:${visitId}` : String(jobId);
}

function unwrapJobProductsGroups(body: unknown): ParsedJobProductsGroup[] {
  const candidates: unknown[] = [];
  if (Array.isArray(body)) {
    candidates.push(...body);
  } else if (body != null && typeof body === "object") {
    const o = body as Record<string, unknown>;
    if (Array.isArray(o.data)) candidates.push(...o.data);
    else if (Array.isArray(o.jobs)) candidates.push(...o.jobs);
    else if (Array.isArray(o.products)) {
      return groupFlatProductLines(o.products);
    }
    else candidates.push(o);
  }

  const groups: ParsedJobProductsGroup[] = [];
  for (const candidate of candidates) {
    groups.push(...parseJobProductsGroup(candidate));
  }
  if (groups.length > 0) return groups;

  if (body != null && typeof body === "object") {
    const data = (body as { data?: unknown }).data;
    if (Array.isArray(data) && data.length > 0) {
      const flat = groupFlatProductLines(data);
      if (flat.length > 0) return flat;
    }
  }
  if (Array.isArray(body) && body.length > 0) {
    return groupFlatProductLines(body);
  }
  return [];
}

function groupFlatProductLines(lines: unknown[]): ParsedJobProductsGroup[] {
  const byKey = new Map<string, ParsedJobProductsGroup>();
  for (const line of lines) {
    if (line == null || typeof line !== "object") continue;
    const o = line as Record<string, unknown>;
    const jobId = pickPositiveInt(o.job_id ?? o.jobId);
    if (jobId == null) continue;
    const visitId = pickPositiveInt(o.visit_id ?? o.visitId);
    const key = selectionKey(jobId, visitId);
    const existing = byKey.get(key) ?? { jobId, visitId, products: [] };
    existing.products.push(...parseJobProductsServicesBody(line));
    byKey.set(key, existing);
  }
  return [...byKey.values()];
}

function findSelectionForGroup(
  jobs: InvoiceClientJobSelection[],
  group: ParsedJobProductsGroup,
): InvoiceClientJobSelection | undefined {
  return jobs.find((job) => {
    const visitId = job.selectedVisit?.id;
    if (group.visitId != null && group.visitId > 0) {
      return job.id === group.jobId && visitId === group.visitId;
    }
    return job.id === group.jobId && (visitId == null || visitId <= 0);
  });
}

function mapSelectionProductsToInvoiceLines(
  jobs: InvoiceClientJobSelection[],
  groups: ParsedJobProductsGroup[],
  options?: FetchInvoiceSelectedJobsProductsOptions,
): ProductServiceItem[] {
  const lines: ProductServiceItem[] = [];

  for (const group of groups) {
    const selection = findSelectionForGroup(jobs, group);
    if (!selection) continue;

    const visit = selection.selectedVisit;
    const visitId = visit?.id;
    const serviceDate =
      visit != null
        ? visitServiceDateFromSelection(visit.start_date, visit.completed_at)
        : undefined;

    if (group.products.length > 0) {
      lines.push(
        ...mapJobProductsToInvoiceServiceItems(group.products, selection.id, {
          visitId,
          serviceDate,
        }),
      );
      continue;
    }

    if (visitId != null && serviceDate && options?.formatVisitProductTitle) {
      lines.push(
        buildVisitPlaceholderInvoiceLine(
          selection.id,
          visitId,
          serviceDate,
          options.formatVisitProductTitle(serviceDate),
        ),
      );
    }
  }

  return lines;
}

function addPlaceholdersForMissingSelections(
  jobs: InvoiceClientJobSelection[],
  groups: ParsedJobProductsGroup[],
  lines: ProductServiceItem[],
  options?: FetchInvoiceSelectedJobsProductsOptions,
): ProductServiceItem[] {
  const covered = new Set(
    groups.map((group) => selectionKey(group.jobId, group.visitId)),
  );
  const result = [...lines];

  for (const job of jobs) {
    const visitId = job.selectedVisit?.id;
    const key = selectionKey(job.id, visitId);
    if (covered.has(key)) continue;

    const serviceDate =
      job.selectedVisit != null
        ? visitServiceDateFromSelection(
            job.selectedVisit.start_date,
            job.selectedVisit.completed_at,
          )
        : undefined;

    if (visitId != null && serviceDate && options?.formatVisitProductTitle) {
      result.push(
        buildVisitPlaceholderInvoiceLine(
          job.id,
          visitId,
          serviceDate,
          options.formatVisitProductTitle(serviceDate),
        ),
      );
    }
  }

  return result;
}

/** POST `…/member/invoices/jobs/products` — products for all selected jobs / visits. */
export async function fetchInvoiceSelectedJobsProducts(
  jobs: InvoiceClientJobSelection[],
  options?: FetchInvoiceSelectedJobsProductsOptions,
): Promise<ProductServiceItem[]> {
  if (jobs.length === 0) return [];

  const payload: {
    client_id?: number;
    jobs: InvoiceSelectedJobProductsRequestItem[];
  } = {
    jobs: buildInvoiceSelectedJobsProductsPayload(jobs),
  };

  if (options?.clientId != null && options.clientId > 0) {
    payload.client_id = options.clientId;
  }

  const { data } = await instance.post<unknown>(
    `${invoicesListUrl()}/jobs/products`,
    payload,
    { headers: { Accept: "application/json" } },
  );

  const groups = unwrapJobProductsGroups(data);
  let lines = mapSelectionProductsToInvoiceLines(jobs, groups, options);
  lines = addPlaceholdersForMissingSelections(jobs, groups, lines, options);

  return lines.sort((a, b) =>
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
