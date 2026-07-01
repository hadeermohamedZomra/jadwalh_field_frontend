import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
  InvoiceClientJobVisit,
  SelectedInvoiceJobLink,
} from "@/modules/invoices/types/invoice-selectable-job";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import {
  productLineTotal,
  roundMoney2,
} from "@/modules/requests/components/addRequest/moneyRounding";
import type { SearchableSelectOption } from "@jadwalh-field/ui";
import { JobsStatusEnum } from "@/modules/jobs/jobs-list-filters";
import {
  readInvoiceJobAddressId,
  resolvePropertyAddressLineFromOptions,
  normalizeInvoiceAddressIds,
} from "@/modules/invoices/utils/invoiceAddressIds";

const JOB_STATUS_SORT_RANK: Record<number, number> = {
  [JobsStatusEnum["Requires Invoices"]]: 0,
  [JobsStatusEnum.Late]: 1,
  [JobsStatusEnum.Today]: 2,
  [JobsStatusEnum.Upcoming]: 3,
  [JobsStatusEnum.Unscheduled]: 4,
  [JobsStatusEnum["Action Required"]]: 4,
};

export function formatClientJobNumber(job: InvoiceClientJob): string {
  const raw = job.number;
  if (raw != null && String(raw).trim() !== "") {
    return String(raw).replace(/^#+\s*/, "").trim();
  }
  return String(job.id);
}

export function formatClientJobAddress(
  address: InvoiceClientJob["address"],
): string {
  if (!address || typeof address !== "object") return "";
  const parts = [address.city, address.province, address.street]
    .map((x) => (x != null ? String(x).trim() : ""))
    .filter(Boolean);
  return parts.join(", ");
}

export function isOneOffInvoiceJob(job: InvoiceClientJob): boolean {
  const typeValue =
    job.type_value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
  if (
    typeValue === "one off" ||
    typeValue === "one-off" ||
    typeValue.includes("one off") ||
    typeValue.includes("one-off")
  ) {
    return true;
  }
  const typeKey = parseInvoiceJobTypeKey(job.type_key);
  return typeKey === 1;
}

function parseInvoiceJobTypeKey(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.trunc(n);
}

export function isVisitBasedRecurringJob(job: InvoiceClientJob): boolean {
  if (isOneOffInvoiceJob(job)) return false;
  return (
    parseInvoiceJobTypeKey(job.type_key) === 2 &&
    parseInvoiceJobTypeKey(job.billing_type_key) === 1
  );
}

/** Recurring jobs billed at a fixed job price (`billing_type_key` = 2). */
export function isFixedPriceRecurringJob(job: InvoiceClientJob): boolean {
  if (isOneOffInvoiceJob(job)) return false;
  return (
    parseInvoiceJobTypeKey(job.type_key) === 2 &&
    parseInvoiceJobTypeKey(job.billing_type_key) === 2
  );
}

export function isDirectSelectJob(job: InvoiceClientJob): boolean {
  return !isVisitBasedRecurringJob(job);
}

function readInvoiceJobVisitBackendTotal(visit: InvoiceClientJobVisit): number {
  const total = visit.total as unknown;
  if (typeof total === "number" && Number.isFinite(total)) return total;
  if (typeof total === "string" && total.trim() !== "") {
    const parsed = Number.parseFloat(total.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function readInvoiceJobBackendTotal(job: InvoiceClientJob): number {
  const total = job.total as unknown;
  if (typeof total === "number" && Number.isFinite(total)) return total;
  if (typeof total === "string" && total.trim() !== "") {
    const parsed = Number.parseFloat(total.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export function isJobArchived(job: InvoiceClientJob): boolean {
  return job.status_key === JobsStatusEnum.Archived;
}

export function shouldShowJobInInvoiceSelectionModal(job: InvoiceClientJob): boolean {
  return !isJobArchived(job);
}

export function sortJobsForInvoiceSelectionModal(
  jobs: InvoiceClientJob[],
): InvoiceClientJob[] {
  return [...jobs].sort((a, b) => {
    const rankA = JOB_STATUS_SORT_RANK[a.status_key] ?? 99;
    const rankB = JOB_STATUS_SORT_RANK[b.status_key] ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    const numA = Number.parseInt(formatClientJobNumber(a).replace(/\D/g, ""), 10) || 0;
    const numB = Number.parseInt(formatClientJobNumber(b).replace(/\D/g, ""), 10) || 0;
    return numA - numB;
  });
}

export function filterJobsForInvoiceSelectionModal(
  jobs: InvoiceClientJob[],
): InvoiceClientJob[] {
  return sortJobsForInvoiceSelectionModal(
    jobs.filter(shouldShowJobInInvoiceSelectionModal),
  );
}

export function uninvoicedColumnLabelKey(
  job: InvoiceClientJob,
):
  | "invoices.selectJobs.completedVisitsZero"
  | "invoices.selectJobs.notInvoicedVisitsCount"
  | "invoices.selectJobs.completedAndUninvoicedCount"
  | null {
  if (!isVisitBasedRecurringJob(job)) return null;
  const visits = getRecurringJobSelectableVisits(job);
  const completedVisits = visits.filter(v => !visitHasLineItems(v)).length;
  const uninvoicedVisits = visits.filter(v => visitHasLineItems(v)).length;
  if (completedVisits <= 0 && uninvoicedVisits <= 0) return "invoices.selectJobs.completedVisitsZero";
  if (uninvoicedVisits > 0 && completedVisits > 0) return "invoices.selectJobs.completedAndUninvoicedCount";
  return "invoices.selectJobs.notInvoicedVisitsCount";
}

export function recurringJobCanExpandVisits(job: InvoiceClientJob): boolean {
  if (!isVisitBasedRecurringJob(job)) return false;
  return (job.visits?.length ?? 0) > 0;
}

export function getRecurringJobSelectableVisits(
  job: InvoiceClientJob,
): InvoiceClientJobVisit[] {
  if (!recurringJobCanExpandVisits(job)) return [];
  const visits = job.visits ?? [];
  return [...visits].sort((a, b) => {
    const dateA = parseVisitSortDate(a.start_date);
    const dateB = parseVisitSortDate(b.start_date);
    if (dateA !== dateB) return dateA - dateB;
    return a.id - b.id;
  });
}

function parseVisitSortDate(value?: string | null): number {
  const raw = value?.trim();
  if (!raw) return Number.MAX_SAFE_INTEGER;
  const parsed = Date.parse(raw.includes("T") ? raw : `${raw}T00:00:00`);
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

/** Visit row subtotal — products/services total for this visit from the API. */
export function readVisitInvoiceSubtotal(visit: InvoiceClientJobVisit): number {
  return readInvoiceJobVisitBackendTotal(visit);
}

export function sumSelectedVisitTotals(
  visits: InvoiceClientJobVisit[],
  selectedVisitIds: Set<number> | undefined,
): number {
  if (!selectedVisitIds?.size) return 0;
  return visits.reduce((sum, visit) => {
    if (!selectedVisitIds.has(visit.id)) return sum;
    return sum + readInvoiceJobVisitBackendTotal(visit);
  }, 0);
}

/** Sum subtotals for jobs/visits chosen in the invoice jobs modal. */
export function sumInvoiceJobSelectionsSubtotal(
  selections: InvoiceClientJobSelection[],
  catalog: InvoiceClientJob[] = [],
): number {
  return roundMoney2(
    selections.reduce((sum, selection) => {
      const job = catalog.find((row) => row.id === selection.id) ?? selection;

      if (selection.selectedVisit != null) {
        return sum + readInvoiceJobVisitBackendTotal(selection.selectedVisit);
      }

      return sum + readInvoiceJobBackendTotal(job);
    }, 0),
  );
}

function isJobSourcedInvoiceLine(item: ProductServiceItem): boolean {
  return item.id.startsWith("invoice-job-");
}

/**
 * Invoice products subtotal.
 * - One-off / fixed-price recurring: backend job `total` (not qty × unit price).
 * - Visit-based recurring: sum of selected visit totals from the backend.
 * - Manual lines (no job prefix): qty × unit price.
 */
export function computeInvoiceProductsSubtotal(
  products: ProductServiceItem[],
  jobSelections: InvoiceClientJobSelection[] = [],
  jobCatalog: InvoiceClientJob[] = [],
): number {
  const manualTotal = roundMoney2(
    products
      .filter((item) => !isJobSourcedInvoiceLine(item))
      .reduce((sum, item) => sum + productLineTotal(item.qty, item.unitPrice), 0),
  );

  if (jobSelections.length === 0) {
    return roundMoney2(
      products.reduce(
        (sum, item) => sum + productLineTotal(item.qty, item.unitPrice),
        0,
      ),
    );
  }

  return roundMoney2(
    manualTotal + sumInvoiceJobSelectionsSubtotal(jobSelections, jobCatalog),
  );
}

export function recurringJobRowSubtotal(
  job: InvoiceClientJob,
  selectableVisits: InvoiceClientJobVisit[],
  selectedVisitIdsByJob: Map<number, Set<number>>,
  selectedJobIds?: Set<number>,
): number {
  // One-off & fixed-price recurring: backend total only — never derive from visits/products.
  if (isOneOffInvoiceJob(job) || isFixedPriceRecurringJob(job)) {
    return readInvoiceJobBackendTotal(job);
  }

  if (recurringJobUsesVisitPicker(job)) {
    return sumSelectedVisitTotals(
      selectableVisits,
      selectedVisitIdsByJob.get(job.id),
    );
  }

  if (!selectedJobIds?.has(job.id)) return 0;
  return readInvoiceJobBackendTotal(job);
}

export function visitHasLineItems(visit: InvoiceClientJobVisit): boolean {
  return (visit.line_items_count ?? visit.products_count ?? 0) > 0;
}

export function recurringJobHasInvoiceableVisits(job: InvoiceClientJob): boolean {
  return getRecurringJobSelectableVisits(job).some(visitHasLineItems);
}

/** Visit-based recurring job where the user must pick invoiceable visits. */
export function recurringJobUsesVisitPicker(job: InvoiceClientJob): boolean {
  if (isOneOffInvoiceJob(job)) return false;
  return recurringJobCanExpandVisits(job) && recurringJobHasInvoiceableVisits(job);
}

/** @deprecated Use {@link recurringJobUsesVisitPicker}. */
export function jobRequiresVisitSelection(job: InvoiceClientJob): boolean {
  return recurringJobUsesVisitPicker(job);
}

/** Job row can be selected directly (no visits, or only non-invoiceable visits). */
export function isInvoiceDirectSelectJob(job: InvoiceClientJob): boolean {
  return !recurringJobUsesVisitPicker(job);
}

export function visitRowStatusLabelKey(
  visit: InvoiceClientJobVisit,
): "invoices.selectJobs.visitStatusCompleted" | "invoices.selectJobs.visitStatusNoLineItems" {
  if (!visitHasLineItems(visit)) {
    return "invoices.selectJobs.visitStatusNoLineItems";
  }
  return "invoices.selectJobs.visitStatusCompleted";
}

export function jobMatchesInitialSelection(
  job: InvoiceClientJob,
  initialJobId: number,
): boolean {
  if (job.id === initialJobId) return true;
  const num = Number.parseInt(formatClientJobNumber(job).replace(/\D/g, ""), 10);
  return Number.isFinite(num) && num > 0 && num === initialJobId;
}

export function resolveInitialSelectedJobIds(
  jobs: InvoiceClientJob[],
  initialJobIds: number[],
): number[] {
  const resolved: number[] = [];
  for (const initialId of initialJobIds) {
    const match = jobs.find((job) => jobMatchesInitialSelection(job, initialId));
    resolved.push(match?.id ?? initialId);
  }
  return [...new Set(resolved)];
}

/** Build continue payload from modal checkbox state. Visits take priority over job-only rows. */
export function buildInvoiceJobSelectionsFromModalState(
  jobs: InvoiceClientJob[],
  selectedJobIds: Set<number>,
  selectedVisitIdsByJob: Map<number, Set<number>>,
): InvoiceClientJobSelection[] {
  const result: InvoiceClientJobSelection[] = [];

  for (const job of jobs) {
    const visits = getRecurringJobSelectableVisits(job);
    const selectedVisitIds = selectedVisitIdsByJob.get(job.id);

    if (recurringJobUsesVisitPicker(job)) {
      if (selectedVisitIds?.size) {
        for (const visit of visits) {
          if (!selectedVisitIds.has(visit.id)) continue;
          result.push({ ...job, selectedVisit: visit });
        }
      }
      continue;
    }

    if (selectedVisitIds?.size) {
      for (const visit of visits) {
        if (!selectedVisitIds.has(visit.id)) continue;
        result.push({ ...job, selectedVisit: visit });
      }
      continue;
    }

    if (selectedJobIds.has(job.id)) {
      result.push(job);
    }
  }

  return result;
}

/** Jobs to show on the invoice form (checked, expanded, or with selected visits). */
export function buildInvoiceJobDisplaySelectionsFromModalState(
  jobs: InvoiceClientJob[],
  selectedJobIds: Set<number>,
  expandedRecurringJobIds: Set<number>,
  selectedVisitIdsByJob: Map<number, Set<number>>,
): InvoiceClientJob[] {
  const included = new Set<number>();
  const result: InvoiceClientJob[] = [];

  const pushJob = (job: InvoiceClientJob) => {
    if (included.has(job.id)) return;
    included.add(job.id);
    result.push(job);
  };

  for (const job of jobs) {
    if (selectedJobIds.has(job.id)) pushJob(job);
    if (expandedRecurringJobIds.has(job.id)) pushJob(job);
    if ((selectedVisitIdsByJob.get(job.id)?.size ?? 0) > 0) pushJob(job);
  }

  return result;
}

export function buildInitialJobSelection(
  jobs: InvoiceClientJob[],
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

    if (recurringJobUsesVisitPicker(job)) {
      expandedRecurringJobIds.add(job.id);
    } else {
      selectedJobIds.add(job.id);
      if (recurringJobCanExpandVisits(job)) {
        expandedRecurringJobIds.add(job.id);
      }
    }
  }

  return { selectedJobIds, expandedRecurringJobIds, selectedVisitIdsByJob };
}

export function toSelectedJobLink(job: InvoiceClientJob): SelectedInvoiceJobLink {
  const addressId = readInvoiceJobAddressId(job);
  return {
    id: job.id,
    jobNumber: formatClientJobNumber(job),
    ...(addressId != null ? { addressId } : {}),
    addressLine: formatClientJobAddress(job.address) || undefined,
  };
}

export function resolveJobAddressLine(
  job: SelectedInvoiceJobLink,
  propertyOptions: SearchableSelectOption[],
): string {
  const line = job.addressLine?.trim();
  if (line) return line;
  return resolvePropertyAddressLineFromOptions(job.addressId, propertyOptions);
}

export function collectLinkedJobAddressLinesFromJobs(
  jobs: InvoiceClientJob[],
  propertyOptions: SearchableSelectOption[] = [],
): string[] {
  const seenAddressIds = new Set<number>();
  const lines: string[] = [];

  for (const job of jobs) {
    const addressId = readInvoiceJobAddressId(job);
    if (addressId != null && seenAddressIds.has(addressId)) continue;

    let address = formatClientJobAddress(job.address).trim();
    if (!address) {
      address = resolvePropertyAddressLineFromOptions(addressId, propertyOptions);
    }
    if (!address) continue;

    if (addressId != null) seenAddressIds.add(addressId);
    lines.push(address);
  }

  return lines;
}

export function collectLinkedJobAddressLinesFromSelections(
  selected: InvoiceClientJobSelection[],
  propertyOptions: SearchableSelectOption[] = [],
): string[] {
  const seenAddressIds = new Set<number>();
  const lines: string[] = [];

  for (const job of selected) {
    const addressId = readInvoiceJobAddressId(job);
    if (addressId != null && seenAddressIds.has(addressId)) continue;

    let address = formatClientJobAddress(job.address).trim();
    if (!address) {
      address = resolvePropertyAddressLineFromOptions(addressId, propertyOptions);
    }
    if (!address) continue;

    if (addressId != null) seenAddressIds.add(addressId);
    lines.push(address);
  }

  return lines;
}

export function formatLinkedJobAddressDisplayFromSelections(
  selected: InvoiceClientJobSelection[],
  propertyOptions: SearchableSelectOption[] = [],
): string {
  return collectLinkedJobAddressLinesFromSelections(
    selected,
    propertyOptions,
  ).join(" · ");
}

export function collectLinkedJobAddressLines(
  jobs: SelectedInvoiceJobLink[],
  propertyOptions: SearchableSelectOption[],
): string[] {
  const seenAddressIds = new Set<number>();
  const lines: string[] = [];

  for (const job of jobs) {
    const addressId = job.addressId;
    if (addressId != null && addressId > 0 && seenAddressIds.has(addressId)) {
      continue;
    }

    const address = resolveJobAddressLine(job, propertyOptions).trim();
    if (!address) continue;

    if (addressId != null && addressId > 0) seenAddressIds.add(addressId);
    lines.push(address);
  }

  return lines;
}

/** Card display lines — ordered by `address_ids`, resolved from job API `address` data. */
export function resolveInvoiceLinkedAddressDisplayLines(
  addressIds: string[],
  linkedJobs: SelectedInvoiceJobLink[],
  propertyOptions: SearchableSelectOption[],
  jobCatalog: InvoiceClientJob[] = [],
): string[] {
  const lineById = new Map<number, string>();

  const registerLine = (id: number | null | undefined, line: string) => {
    const trimmed = line.trim();
    if (id == null || id <= 0 || !trimmed) return;
    if (!lineById.has(id)) lineById.set(id, trimmed);
  };

  for (const link of linkedJobs) {
    const catalogJob = jobCatalog.find((row) => row.id === link.id);
    const id =
      link.addressId ??
      (catalogJob ? readInvoiceJobAddressId(catalogJob) : null);
    registerLine(
      id,
      resolveJobAddressLine(link, propertyOptions) ||
        (catalogJob ? formatClientJobAddress(catalogJob.address).trim() : ""),
    );
  }

  const seenIds = new Set<number>();
  const lines: string[] = [];

  for (const rawId of normalizeInvoiceAddressIds(addressIds)) {
    const id = Number(rawId);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const line =
      lineById.get(id) ??
      resolvePropertyAddressLineFromOptions(id, propertyOptions);
    if (!line) continue;
    lines.push(line);
  }

  if (lines.length > 0) return lines;

  return collectLinkedJobAddressLines(linkedJobs, propertyOptions);
}

export function formatLinkedJobAddressDisplay(
  jobs: SelectedInvoiceJobLink[],
  propertyOptions: SearchableSelectOption[],
): string {
  return collectLinkedJobAddressLines(jobs, propertyOptions).join(" · ");
}

export function buildLinkedJobLinksFromJobs(
  jobs: InvoiceClientJob[],
): SelectedInvoiceJobLink[] {
  const links: SelectedInvoiceJobLink[] = [];
  const seenJobIds = new Set<number>();
  for (const job of jobs) {
    if (seenJobIds.has(job.id)) continue;
    seenJobIds.add(job.id);
    links.push(toSelectedJobLink(job));
  }
  return links;
}

export function buildSelectedJobLinksFromJobs(
  selected: InvoiceClientJobSelection[],
): SelectedInvoiceJobLink[] {
  const links: SelectedInvoiceJobLink[] = [];
  const seenKeys = new Set<string>();
  for (const job of selected) {
    const visitId = job.selectedVisit?.id;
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
  catalog: InvoiceClientJob[],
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
      job ? toSelectedJobLink(job) : { id, jobNumber: String(jobId) },
    );
  }
  return links;
}
