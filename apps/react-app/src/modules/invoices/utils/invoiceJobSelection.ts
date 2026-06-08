import type {
  InvoiceSelectableJob,
  InvoiceSelectableJobPendingVisit,
  SelectedInvoiceJobLink,
} from "@/modules/invoices/types/invoice-selectable-job";
import type { SearchableSelectOption } from "@jadwalh-field/ui";
import {
  JobsStatusEnum,
  VisitsStatusEnum,
} from "@/modules/jobs/jobs-list-filters";

function parseJobNumberSortValue(jobNumber: string): number {
  const digits = jobNumber.replace(/\D/g, "");
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) ? n : 0;
}

/** Status bucket order for jobs popup (Requires Invoicing first). */
const JOB_STATUS_SORT_RANK: Record<number, number> = {
  [JobsStatusEnum["Requires Invoices"]]: 0,
  [JobsStatusEnum.Late]: 1,
  [JobsStatusEnum.Today]: 2,
  [JobsStatusEnum.Upcoming]: 3,
  [JobsStatusEnum.Unscheduled]: 4,
  [JobsStatusEnum["Action Required"]]: 4,
};

function visitScheduledSortKey(visit: InvoiceSelectableJobPendingVisit): string {
  return visit.scheduledDate?.trim() || visit.date?.trim() || "";
}

export function sortJobsForInvoiceSelectionModal(
  jobs: InvoiceSelectableJob[],
): InvoiceSelectableJob[] {
  return [...jobs].sort((a, b) => {
    const rankA = JOB_STATUS_SORT_RANK[a.statusKey] ?? 99;
    const rankB = JOB_STATUS_SORT_RANK[b.statusKey] ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    return (
      parseJobNumberSortValue(a.jobNumber) -
      parseJobNumberSortValue(b.jobNumber)
    );
  });
}

export function isJobArchived(job: InvoiceSelectableJob): boolean {
  return job.statusKey === JobsStatusEnum.Archived;
}

/** Job status is not Archived. */
export function shouldShowJobInInvoiceSelectionModal(
  job: InvoiceSelectableJob,
): boolean {
  return !isJobArchived(job);
}

export function displayUninvoicedAmount(job: InvoiceSelectableJob): number {
  return Math.max(0, job.uninvoiced);
}

export function isVisitBasedRecurringJob(job: InvoiceSelectableJob): boolean {
  return job.isRecurring && job.billingType === "visit_based";
}

export function isFixedPriceRecurringJob(job: InvoiceSelectableJob): boolean {
  return job.isRecurring && job.billingType === "fixed_price";
}

/** One-off or recurring fixed-price — select job row directly (no visit expand). */
export function isDirectSelectJob(job: InvoiceSelectableJob): boolean {
  return !isVisitBasedRecurringJob(job);
}

export function filterJobsForInvoiceSelectionModal(
  jobs: InvoiceSelectableJob[],
): InvoiceSelectableJob[] {
  return sortJobsForInvoiceSelectionModal(
    jobs.filter(shouldShowJobInInvoiceSelectionModal),
  );
}

export function uninvoicedColumnLabelKey(
  job: InvoiceSelectableJob,
):
  | "invoices.selectJobs.completedVisitsZero"
  | "invoices.selectJobs.notInvoicedVisitsCount"
  | null {
  if (!isVisitBasedRecurringJob(job)) return null;
  const completed = job.completedVisitsCount ?? 0;
  if (completed <= 0) return "invoices.selectJobs.completedVisitsZero";
  const notInvoiced = job.notInvoicedCompletedVisitsCount ?? 0;
  if (notInvoiced > 0) return "invoices.selectJobs.notInvoicedVisitsCount";
  return "invoices.selectJobs.completedVisitsZero";
}

/** Visit-based recurring with completed, not-invoiced visits — expand on parent select. */
export function recurringJobCanExpandVisits(job: InvoiceSelectableJob): boolean {
  if (!isVisitBasedRecurringJob(job)) return false;
  return (job.notInvoicedCompletedVisitsCount ?? 0) > 0;
}

function isCompletedNotInvoicedVisit(
  visit: InvoiceSelectableJobPendingVisit,
): boolean {
  if (visit.isInvoiced === true) return false;
  if (visit.statusKey === VisitsStatusEnum.Completed) return true;
  return visit.isCompleted === true;
}

/** Completed, not-invoiced visits sorted by scheduled date ascending. */
export function getRecurringJobSelectableVisits(
  job: InvoiceSelectableJob,
): InvoiceSelectableJobPendingVisit[] {
  if (!isVisitBasedRecurringJob(job) || !recurringJobCanExpandVisits(job)) {
    return [];
  }
  return (job.selectableVisits ?? [])
    .filter(isCompletedNotInvoicedVisit)
    .sort((a, b) =>
      visitScheduledSortKey(a).localeCompare(visitScheduledSortKey(b)),
    );
}

/** Sum `subtotal` for visits whose ids are in `selectedVisitIds`. */
export function sumSelectedVisitSubtotals(
  visits: InvoiceSelectableJobPendingVisit[],
  selectedVisitIds: Set<number> | undefined,
): number {
  if (!selectedVisitIds?.size) return 0;
  return visits.reduce((sum, visit) => {
    if (!selectedVisitIds.has(visit.id)) return sum;
    const amount = visit.subtotal;
    return sum + (typeof amount === "number" && Number.isFinite(amount) ? amount : 0);
  }, 0);
}

/** Subtotal on parent row — sum of selected visits for visit-based; job total otherwise. */
export function recurringJobRowSubtotal(
  job: InvoiceSelectableJob,
  selectableVisits: InvoiceSelectableJobPendingVisit[],
  selectedVisitIdsByJob: Map<number, Set<number>>,
): number {
  if (isVisitBasedRecurringJob(job)) {
    return sumSelectedVisitSubtotals(
      selectableVisits,
      selectedVisitIdsByJob.get(job.id),
    );
  }
  return job.subtotal;
}

export function visitHasLineItems(
  visit: InvoiceSelectableJobPendingVisit,
): boolean {
  return visit.hasLineItems !== false;
}

export function visitRowStatusLabelKey(
  visit: InvoiceSelectableJobPendingVisit,
): "invoices.selectJobs.visitStatusCompleted" | "invoices.selectJobs.visitStatusNoLineItems" {
  if (!visitHasLineItems(visit)) {
    return "invoices.selectJobs.visitStatusNoLineItems";
  }
  return "invoices.selectJobs.visitStatusCompleted";
}

export function jobMatchesInitialSelection(
  job: InvoiceSelectableJob,
  initialJobId: number,
): boolean {
  if (job.id === initialJobId) return true;
  const jobNumberValue = parseJobNumberSortValue(job.jobNumber);
  if (jobNumberValue > 0 && jobNumberValue === initialJobId) return true;
  return false;
}

export function resolveInitialSelectedJobIds(
  jobs: InvoiceSelectableJob[],
  initialJobIds: number[],
): number[] {
  const resolved: number[] = [];
  for (const initialId of initialJobIds) {
    const match = jobs.find((job) => jobMatchesInitialSelection(job, initialId));
    resolved.push(match?.id ?? initialId);
  }
  return [...new Set(resolved)];
}

export function buildInitialJobSelection(
  jobs: InvoiceSelectableJob[],
  initialSelectedJobIds: number[],
): {
  selectedJobIds: Set<number>;
  expandedRecurringJobIds: Set<number>;
  selectedVisitIdsByJob: Map<number, Set<number>>;
} {
  const selectedJobIds = new Set<number>();
  const expandedRecurringJobIds = new Set<number>();
  const selectedVisitIdsByJob = new Map<number, Set<number>>();

  for (const initialId of initialSelectedJobIds) {
    const job = jobs.find((row) => jobMatchesInitialSelection(row, initialId));
    if (!job) continue;

    if (recurringJobCanExpandVisits(job)) {
      expandedRecurringJobIds.add(job.id);
    } else if (isDirectSelectJob(job)) {
      selectedJobIds.add(job.id);
    }
  }

  return { selectedJobIds, expandedRecurringJobIds, selectedVisitIdsByJob };
}

export function toSelectedJobLink(
  job: Pick<
    InvoiceSelectableJob,
    "id" | "jobNumber" | "addressId" | "addressLine"
  >,
): SelectedInvoiceJobLink {
  return {
    id: job.id,
    jobNumber: job.jobNumber,
    addressId: job.addressId,
    addressLine: job.addressLine?.trim() || undefined,
  };
}

export function resolveJobAddressLine(
  job: SelectedInvoiceJobLink,
  propertyOptions: SearchableSelectOption[],
): string {
  const line = job.addressLine?.trim();
  if (line) return line;
  if (job.addressId != null) {
    const option = propertyOptions.find(
      (o) => o.value === String(job.addressId),
    );
    return option?.text?.trim() || option?.description?.trim() || "";
  }
  return "";
}

/** Unique property lines from linked jobs (preserves order). */
export function collectLinkedJobAddressLines(
  jobs: SelectedInvoiceJobLink[],
  propertyOptions: SearchableSelectOption[],
): string[] {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const job of jobs) {
    const address = resolveJobAddressLine(job, propertyOptions).trim();
    if (!address) continue;
    const key =
      job.addressId != null
        ? `${job.addressId}::${address.toLowerCase()}`
        : address.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(address);
  }
  return lines;
}

export function formatLinkedJobAddressDisplay(
  jobs: SelectedInvoiceJobLink[],
  propertyOptions: SearchableSelectOption[],
): string {
  return collectLinkedJobAddressLines(jobs, propertyOptions).join(" · ");
}

export function buildSelectedJobLinksFromJobs(
  selected: InvoiceSelectableJob[],
): SelectedInvoiceJobLink[] {
  const links: SelectedInvoiceJobLink[] = [];
  const seenKeys = new Set<string>();
  for (const job of selected) {
    const visitId = job.pendingVisit?.id;
    const key =
      visitId != null && visitId > 0 ? `${job.id}:${visitId}` : String(job.id);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    links.push({
      ...toSelectedJobLink(job),
      ...(visitId != null && visitId > 0 ? { visitId } : {}),
    });
  }
  return links;
}

export function resolveLinkedJobsFromCatalog(
  jobIds: number[],
  catalog: InvoiceSelectableJob[],
): SelectedInvoiceJobLink[] {
  const links: SelectedInvoiceJobLink[] = [];
  const seenJobIds = new Set<number>();
  for (const jobId of jobIds) {
    const job =
      catalog.find((row) => jobMatchesInitialSelection(row, jobId)) ??
      catalog.find((row) => row.id === jobId);
    const id = job?.id ?? jobId;
    if (seenJobIds.has(id)) continue;
    seenJobIds.add(id);
    links.push(
      job
        ? toSelectedJobLink(job)
        : { id, jobNumber: String(jobId) },
    );
  }
  return links;
}
