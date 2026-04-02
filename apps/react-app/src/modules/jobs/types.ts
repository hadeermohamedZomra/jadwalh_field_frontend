import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { Note } from "../requests/components/note/types";
import type { RequestsFilters, ScheduleAssessment } from "../requests/types";

/** Service request row as shown on the Jobs list (same API as requests, plus job-specific fields). */
export interface Job {
  title_key: number;
  title_value: string;
  id: number | string;
  /** Total job cost when API provides it */
  totalCost?: number | null;
  /** First visit date for an incomplete visit (ISO or raw string from API) */
  firstVisitDate?: string | null;
  /** True when job is recurring (vs one-off) */
  isRecurring?: boolean;
  jobId: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
  clientName: string;
  companyName?: string;
  street: string;
  city: string;
  province: string;
  location: string;
  /** Display title (list + detail header); list rows map from request title. */
  title?: string;
  clientId?: string;
  clientImageUrl?: string;
  jobValue: string;
  /** Present on job detail / show API */
  scheduleAssessments?: ScheduleAssessment[];
  notes?: Note[];
  /** Job detail API `sales_person` when string or mappable */
  salesPerson?: string | null;
}

export interface JobsListFilters extends RequestsFilters {
  jobType?: string;
}
