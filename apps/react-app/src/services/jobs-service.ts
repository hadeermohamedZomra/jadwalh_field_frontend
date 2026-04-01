/**
 * Jobs list: same member API as service requests, with job-specific row mapping.
 */

import { useInfiniteQuery } from "@tanstack/react-query";
import type { ServiceRequestApi } from "./types";
import type { Job } from "@/modules/jobs/types";
import {
  mapApiToRequest,
  normalizeServiceRequestListRow,
  fetchServiceRequestsPaginated,
  type GetServiceRequestsParams,
} from "./request-service";
import type { ServiceRequestsListResponse } from "./types";

function pickNumericCost(
  raw: Record<string, unknown>,
  keys: string[],
): number | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = parseFloat(v.replace(/,/g, ""));
      if (!Number.isNaN(n)) return n;
    }
  }
  return undefined;
}

function pickString(
  raw: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return undefined;
}

function mapJobExtraFields(
  item: ServiceRequestApi,
): Pick<Job, "totalCost" | "firstVisitDate" | "isRecurring"> {
  const raw = item as unknown as Record<string, unknown>;
  const totalCost = pickNumericCost(raw, [
    "total_cost",
    "grand_total",
    "total",
    "amount",
  ]);
  const firstVisitDate =
    pickString(raw, [
      "first_visit_date",
      "next_visit_date",
      "first_incomplete_visit_date",
    ]) ?? null;

  const isRecurring =
    raw.is_recurring === true ||
    raw.is_recurring === 1 ||
    (typeof raw.recurrence_type === "string" &&
      /recurr|repeat|subscription/i.test(raw.recurrence_type));

  return {
    totalCost: totalCost ?? null,
    firstVisitDate,
    isRecurring,
  };
}

export function mapApiToJob(item: ServiceRequestApi): Job {
  const normalized = normalizeServiceRequestListRow(item);
  return {
    ...mapApiToRequest(normalized),
    ...mapJobExtraFields(normalized),
  };
}

export async function getJobs(
  params?: GetServiceRequestsParams,
): Promise<{ data: Job[]; meta: ServiceRequestsListResponse["meta"] }> {
  const { rows, meta } = await fetchServiceRequestsPaginated(params);
  return {
    data: rows.map((row) => mapApiToJob(row)),
    meta,
  };
}

/** Paginated jobs list with infinite scroll (filters without `page`). */
export function useInfiniteJobs(
  params: Omit<GetServiceRequestsParams, "page"> | undefined,
) {
  return useInfiniteQuery({
    queryKey: ["jobs", "infinite", params],
    queryFn: ({ pageParam }) =>
      getJobs({
        ...params,
        page: pageParam as number,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta;
      if (m == null) return undefined;
      if (m.current_page >= m.last_page) return undefined;
      return m.current_page + 1;
    },
  });
}
