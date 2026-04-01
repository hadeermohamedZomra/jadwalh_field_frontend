/**
 * Jobs list API — separate from service requests (`request-service`).
 * Endpoint: GET {{url}}/:tenant/member/jobs?page=1&search=&status[]=
 * Row shape matches `ServiceRequestApi` for mapping; backend may wrap rows as `jobs` or Laravel `data` + `meta`.
 */

import { useInfiniteQuery } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ServiceRequestApi } from "./types";
import type { ServiceRequestsListResponse } from "./types";
import type { Job } from "@/modules/jobs/types";
import {
  mapApiToRequest,
  normalizeServiceRequestListRow,
} from "./request-service";
import { parseMemberPaginatedList } from "./member-list-parse";

const jobsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/jobs`;

/** Query params for the jobs index (aligned with service-requests filters where applicable). */
export interface GetJobsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
}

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
): Pick<
  Job,
  "totalCost" | "firstVisitDate" | "isRecurring" | "title_key" | "title_value"
> {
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
    title_key: raw.title_key as number,
    title_value: raw.title_value as string,
  };
}

export function mapApiToJob(item: ServiceRequestApi): Job {
  const normalized = normalizeServiceRequestListRow(item);
  return {
    ...mapApiToRequest(normalized),
    ...mapJobExtraFields(normalized),
  };
}

async function fetchJobsPaginated(
  params?: GetJobsParams,
): Promise<{
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  const { data: body } = await instance.get<unknown>(jobsListUrl(), {
    params: params ?? { page: 1 },
  });
  return parseMemberPaginatedList(body, "jobs");
}

export async function getJobs(
  params?: GetJobsParams,
): Promise<{ data: Job[]; meta: ServiceRequestsListResponse["meta"] }> {
  const { rows, meta } = await fetchJobsPaginated(params);
  return {
    data: rows.map((row) => mapApiToJob(row)),
    meta,
  };
}

/** Paginated jobs list with infinite scroll (filters without `page`). */
export function useInfiniteJobs(
  params: Omit<GetJobsParams, "page"> | undefined,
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
