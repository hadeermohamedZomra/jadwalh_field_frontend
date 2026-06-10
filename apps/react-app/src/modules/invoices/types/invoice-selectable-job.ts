/** GET `…/member/invoices/jobs` — job row (used as returned by the API). */
export interface InvoiceClientJobAddress {
  id?: number | null;
  street?: string | null;
  city?: string | null;
  province?: string | null;
}

export interface InvoiceClientJobVisit {
  id: number;
  title?: string | null;
  status_key?: number | null;
  status_value?: string | null;
  start_date?: string | null;
  completed_at?: string | null;
  total?: number | null;
  line_items_count?: number | null;
  products_count?: number | null;
}

export interface InvoiceClientJob {
  id: number;
  title?: string | null;
  status_key: number;
  status_value?: string | null;
  number?: number | string | null;
  type_key?: number | null;
  type_value?: string | null;
  billing_type_key?: number | null;
  billing_type_value?: string | null;
  total?: number | null;
  /** May be null for visit-based recurring jobs; use `visits` when absent. */
  un_invoiced?: number | null;
  /** Derived from `address.id` after normalization; not sent at job root by the API. */
  address_id?: number | null;
  /** Property / service address nested on each job row. */
  address?: InvoiceClientJobAddress | null;
  visits?: InvoiceClientJobVisit[] | null;
}

/** Job (+ optional visit) chosen in the modal Continue action. */
export type InvoiceClientJobSelection = InvoiceClientJob & {
  selectedVisit?: InvoiceClientJobVisit;
};

export type SelectedInvoiceJobLink = {
  id: number;
  jobNumber: string;
  visitId?: number;
  addressId?: number;
  addressLine?: string;
};

/** @deprecated Use {@link InvoiceClientJob}. */
export type InvoiceSelectableJob = InvoiceClientJob;

/** @deprecated Use {@link InvoiceClientJobVisit}. */
export type InvoiceSelectableJobPendingVisit = InvoiceClientJobVisit;

/** @deprecated Use {@link InvoiceClientJobSelection}. */
export type InvoiceSelectableJobWithVisit = InvoiceClientJobSelection;
