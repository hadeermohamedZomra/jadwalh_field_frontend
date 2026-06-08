import type {
  InvoiceSelectableJob,
  InvoiceSelectableJobPendingVisit,
} from "@/modules/invoices/types/invoice-selectable-job";

function parseJobNumberSortValue(jobNumber: string): number {
  const digits = jobNumber.replace(/\D/g, "");
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) ? n : 0;
}

/** Job must have a total and uninvoiced > 0 (see story matrix). */
export function jobHasInvoiceableTotal(job: InvoiceSelectableJob): boolean {
  return Number.isFinite(job.subtotal) && job.subtotal > 0;
}

export function shouldShowJobInInvoiceSelectionModal(
  job: InvoiceSelectableJob,
): boolean {
  if (!jobHasInvoiceableTotal(job)) return false;
  return job.isOpen;
}

export function displayUninvoicedAmount(job: InvoiceSelectableJob): number {
  return Math.max(0, job.uninvoiced);
}

export function isVisitBasedRecurringJob(job: InvoiceSelectableJob): boolean {
  return job.isRecurring && job.billingType === "visit_based";
}

export function sortJobsForInvoiceSelection(
  jobs: InvoiceSelectableJob[],
): InvoiceSelectableJob[] {
  const visitBased = jobs.filter(isVisitBasedRecurringJob);
  const rest = jobs.filter((j) => !isVisitBasedRecurringJob(j));

  const byJobNumberDesc = (a: InvoiceSelectableJob, b: InvoiceSelectableJob) =>
    parseJobNumberSortValue(b.jobNumber) - parseJobNumberSortValue(a.jobNumber);

  const byJobNumberThenUninvoiced = (
    a: InvoiceSelectableJob,
    b: InvoiceSelectableJob,
  ) => {
    const byNum = byJobNumberDesc(a, b);
    if (byNum !== 0) return byNum;
    return displayUninvoicedAmount(b) - displayUninvoicedAmount(a);
  };

  return [
    ...visitBased.sort(byJobNumberDesc),
    ...rest.sort(byJobNumberThenUninvoiced),
  ];
}

export function filterJobsForInvoiceSelectionModal(
  jobs: InvoiceSelectableJob[],
): InvoiceSelectableJob[] {
  return sortJobsForInvoiceSelection(
    jobs.filter(shouldShowJobInInvoiceSelectionModal),
  );
}

export function uninvoicedColumnLabelKey(
  job: InvoiceSelectableJob,
): "invoices.selectJobs.completedVisitsZero" | "invoices.selectJobs.notInvoicedVisitsCount" | null {
  if (!isVisitBasedRecurringJob(job)) return null;
  const completed = job.completedVisitsCount ?? 0;
  if (completed <= 0) return "invoices.selectJobs.completedVisitsZero";
  const notInvoiced = job.notInvoicedCompletedVisitsCount ?? 0;
  if (notInvoiced > 0) return "invoices.selectJobs.notInvoicedVisitsCount";
  return null;
}

export function jobNeedsPendingVisitSelection(job: InvoiceSelectableJob): boolean {
  if (!isVisitBasedRecurringJob(job)) return false;
  const completed = job.completedVisitsCount ?? 0;
  if (completed <= 0) return false;
  const notInvoiced = job.notInvoicedCompletedVisitsCount ?? 0;
  return notInvoiced <= 0 && job.pendingVisit != null;
}

/** Visit rows shown below a recurring visit-based job (with checkboxes). */
export function getRecurringJobSelectableVisits(
  job: InvoiceSelectableJob,
): InvoiceSelectableJobPendingVisit[] {
  if (!isVisitBasedRecurringJob(job)) return [];
  if (job.selectableVisits?.length) return job.selectableVisits;
  if (job.pendingVisit != null && jobNeedsPendingVisitSelection(job)) {
    return [job.pendingVisit];
  }
  return [];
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
  selectedVisitIdsByJob: Map<number, Set<number>>;
} {
  const selectedJobIds = new Set<number>();
  const selectedVisitIdsByJob = new Map<number, Set<number>>();

  for (const initialId of initialSelectedJobIds) {
    const job = jobs.find((row) => jobMatchesInitialSelection(row, initialId));
    if (!job) continue;

    const visits = getRecurringJobSelectableVisits(job);
    if (visits.length > 0) {
      selectedVisitIdsByJob.set(
        job.id,
        new Set(visits.map((visit) => visit.id)),
      );
    }
    selectedJobIds.add(job.id);
  }

  return { selectedJobIds, selectedVisitIdsByJob };
}
