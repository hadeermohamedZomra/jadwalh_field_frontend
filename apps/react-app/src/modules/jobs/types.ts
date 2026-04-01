import type { Request, RequestsFilters } from "../requests/types";

/** Service request row as shown on the Jobs list (same API as requests, plus job-specific fields). */
export interface Job extends Request {
  title_key: number;
  title_value: string;
  /** Total job cost when API provides it */
  totalCost?: number | null;
  /** First visit date for an incomplete visit (ISO or raw string from API) */
  firstVisitDate?: string | null;
  /** True when job is recurring (vs one-off) */
  isRecurring?: boolean;
}

export interface JobsListFilters extends RequestsFilters {
  jobType?: string;
}
