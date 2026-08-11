import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { Note } from "../requests/components/note/types";
import type { RequestsFilters, ScheduleAssessment } from "../requests/types";
import type { ClientStatus } from "../clients/types";
import type { ClientCustomFieldViewRow } from "@/services/types";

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
  /** From job view API `is_closed` when present (1/true = closed). */
  isClosed?: boolean;
  jobId: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
  clientName: string;
  clientTitle: string;
  clientStatus: ClientStatus;
  clientStatusKey: number;
  clientStatusLabel: string;
  companyName?: string;
  street: string;
  city: string;
  province: string;
  location: string;
  /** Display title (list + detail header); list rows map from request title. */
  title?: string;
  clientId?: number;
  clientImageUrl?: string;
  jobValue: string;
  /** Present on job detail / show API */
  scheduleAssessments?: ScheduleAssessment[];
  notes?: Note[];
  /** Job detail API `sales_person` when string or mappable */
  salesPerson?: string | null;
  /** Quote this job was created from (job detail API `quote`). */
  quote?: {
    id: number;
    number?: string;
    serviceRequest?: {
      id: number;
      createdAt?: string;
    } | null;
  } | null;
  /** Source request when the job was converted directly from a request (job detail API `service_request`). */
  serviceRequest?: {
    id: number;
    createdAt?: string;
  } | null;
  customFields?: ClientCustomFieldViewRow[];
  frequency_value: string;
}

/** Jobs list uses a single status id in the URL (`status=…`); `RequestsFilters` allows `status[]` for other lists. */
export interface JobsListFilters extends Omit<RequestsFilters, "status"> {
  jobType?: string;
  /** One `service_request_status_enum` id as a string; empty = no status filter (all). */
  status?: string;
  /** Invoice id from URL (`?invoice=`) — deep link from invoice delete confirmation. */
  invoice?: string;
}

/** Attachment on a job line item (product/service row). */
export interface JobProductLineAttachment {
  id: number;
  name: string;
  url: string;
  size?: string;
}

/** Job detail “Products / Services” tab row — matches `member/jobs/:id/products-services` line shape. */
export interface JobProductLineItem {
  id: number;
  productId: number;
  name: string;
  quantity: number;
  unitCost: number;
  markup: number;
  unitPrice: number;
  total: number;
  description?: string;
  attachments: JobProductLineAttachment[];
  /** Catalog / API: product vs service (e.g. `item_type_key` / `item_type_value`). */
  itemTypeKey?: number;
  itemTypeValue?: string;
}
