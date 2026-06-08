import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Billing option for recurring jobs (from API). */
export type InvoiceJobBillingType = "visit_based" | "fixed_price" | "unknown";

/** Visit row when all completed visits are already invoiced (recurring / visit-based). */
export interface InvoiceSelectableJobPendingVisit {
  id: number;
  statusKey?: number;
  statusLabel?: string;
  date?: string | null;
  subtotal?: number | null;
  /** Resolved badge variant when `statusKey` is a visit status. */
  status?: StatusBadgeStatus;
}

/** Job row in the “Select jobs to invoice” modal. */
export interface InvoiceSelectableJob {
  id: number;
  jobNumber: string;
  title: string;
  statusKey: number;
  statusLabel: string;
  /** Resolved badge variant for `StatusBadge` (e.g. `overdue` for Late). */
  status: StatusBadgeStatus;
  addressLine: string;
  /** Job total from API. */
  subtotal: number;
  /** max(0, job total − sum of created invoices). */
  uninvoiced: number;
  isOpen: boolean;
  isRecurring: boolean;
  billingType: InvoiceJobBillingType;
  clientId?: number;
  addressId?: number;
  completedVisitsCount?: number;
  notInvoicedCompletedVisitsCount?: number;
  /** When all completed visits are invoiced — first not-completed visit to pick. */
  pendingVisit?: InvoiceSelectableJobPendingVisit | null;
  /** Completed not-invoiced visits (recurring / visit-based). */
  selectableVisits?: InvoiceSelectableJobPendingVisit[];
}

export type SelectedInvoiceJobLink = {
  id: number;
  jobNumber: string;
  visitId?: number;
  addressId?: number;
  addressLine?: string;
};
