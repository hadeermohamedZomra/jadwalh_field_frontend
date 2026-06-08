import { useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "@/lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import type { InvoiceSelectableJob } from "@/modules/invoices/types/invoice-selectable-job";
import { extractInvoiceSelectableJobs } from "@/modules/invoices/utils/mapInvoiceSelectableJob";
import { filterJobsForInvoiceSelectionModal } from "@/modules/invoices/utils/invoiceJobSelection";
import { mapJobProductsToInvoiceServiceItems } from "@/modules/invoices/utils/invoiceJobProducts";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { getJobProductsServices } from "@/services/jobs-service";

const invoicesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/invoices`;

/** GET `…/member/invoices/client-jobs/:clientId` — jobs eligible for invoicing. */
export async function fetchInvoiceClientJobs(
  clientId: number,
): Promise<InvoiceSelectableJob[]> {
  const { data } = await instance.get<unknown>(
    `${invoicesListUrl()}/client-jobs/${encodeURIComponent(String(clientId))}`,
    { headers: { Accept: "application/json" } },
  );
  let payload: unknown = data;
  if (
    payload != null &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data: unknown }).data != null
  ) {
    payload = (payload as { data: unknown }).data;
  }
  return extractInvoiceSelectableJobs(payload);
}

export function useInvoiceClientJobs(
  clientId: number | null | undefined,
  options?: { enabled?: boolean },
) {
  const enabled =
    options?.enabled !== false &&
    clientId != null &&
    Number.isFinite(clientId) &&
    clientId > 0;

  return useQuery({
    queryKey: ["invoices", "client-jobs", clientId],
    queryFn: async () => {
      const jobs = await fetchInvoiceClientJobs(clientId!);
      return filterJobsForInvoiceSelectionModal(jobs);
    },
    enabled,
  });
}

function resolveVisitIdForJobProducts(
  job: InvoiceSelectableJob,
): number | undefined {
  const visitId = job.pendingVisit?.id;
  return visitId != null && visitId > 0 ? visitId : undefined;
}

/** GET `…/member/jobs/:jobId/products-services` for each selected invoice job (optional `visit_id`). */
export async function fetchInvoiceSelectedJobsProducts(
  jobs: InvoiceSelectableJob[],
): Promise<ProductServiceItem[]> {
  if (jobs.length === 0) return [];

  const batches = await Promise.all(
    jobs.map(async (job) => {
      const visitId = resolveVisitIdForJobProducts(job);
      try {
        const products = await getJobProductsServices(String(job.id), {
          visitId,
        });
        return mapJobProductsToInvoiceServiceItems(products, job.id, visitId);
      } catch {
        return [];
      }
    }),
  );

  return batches.flat();
}
