import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";
import type { ClientCustomFieldViewRow } from "@/services/types";
import type { ClientViewVisibility } from "./clientHubVisibility";
import type { InvoiceDatePeriodFilter } from "./invoice-list-filters";
import type { Note } from "@/modules/requests/components/note/types";

/** PDF attachment metadata from GET `…/invoices/view/:id`. */
export interface InvoicePdfAttachment {
  url: string;
  size?: string;
}

/** Optional product/service line from the invoice API. */
export interface InvoiceProductLine {
  title: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  /** API `service_date` when present. */
  serviceDate?: string;
}

export interface InvoiceListItem {
  id: number;
  status: StatusBadgeStatus;
  invoiceTitle?: string;
  statusKey: number;
  statusLabel: string;
  clientName: string;
  clientFirstName?: string;
  clientLastName?: string;
  clientTitle?: string;
  clientArabicTitle?: string;
  clientEnglishTitle?: string;
  /** Client `title_key` from API — title prefix only when `!== 0`. */
  clientTitleKey?: number;
  clientId?: number;
  companyName?: string;
  clientStatus: ClientStatus;
  clientStatusKey: number;
  clientStatusLabel: string;
  /** Street, city, province (or API `short_address` / `title`). */
  propertyLine: string;
  /** Individual formatted address lines from API `addresses[]`. */
  addressLines?: string[];
  /** Client property / service address id when the API includes it on `address` / `property`. */
  propertyAddressId?: number;
  /** Display reference e.g. `#1024` */
  invoiceNumberDisplay: string;
  /** Invoice subject / title from API (`subject` / `title`). */
  subject?: string;
  /** API `issue_date` — display exactly as returned. */
  issue_date?: string | null;
  /** API `due_date` — display exactly as returned. */
  due_date?: string | null;
  /** API `payment_name`. */
  payment_name?: string | null;
  /** @deprecated Use `issue_date`. */
  issueDate?: string | null;
  createdAt: string;
  totalAmount: number | null;
  /** Pre-formatted total from list API (e.g. `280.00 SAR`). */
  totalDisplay?: string;
  /** Outstanding balance when API returns `balance`. */
  balanceAmount?: number | null;
  /** Pre-formatted balance from list API (e.g. `99.99 USD`). */
  balanceDisplay?: string;
  /** Client email from nested `client.email` on list rows. */
  clientEmail?: string;
  /** @deprecated Use `due_date`. */
  dueDate?: string | null;
  /** @deprecated Prefer `paymentTerms`; list cards use `dueDate` only. */
  paymentTermLabel?: string | null;
  /** Notes from show/detail API (`notes[]`). */
  notes?: Note[];
  /** When the list/detail API returns `custom_fields`. */
  customFields?: ClientCustomFieldViewRow[];
  /** Contract / disclaimer — when set, detail cards show copy instead of placeholders. */
  clientMessage?: string;
  contractDisclaimerText?: string;
  lineItems?: InvoiceProductLine[];
  subtotalAmount?: number | null;
  discountAmount?: number | null;
  vatAmount?: number | null;
  /** Sum of deposits / payments applied to the invoice when the API provides it. */
  depositsAmount?: number | null;
  invoiceBalanceAmount?: number | null;
  accountBalanceAmount?: number | null;
  viewedClientHubAt?: string | null;
  /** @deprecated Use `payment_name`. */
  paymentTerms?: string | null;
  paidAt?: string | null;
  salesPerson?: string | null;
  /** Shown next to “Confirm payment” when provided by the API. */
  confirmPaymentDateLabel?: string | null;
  /**
   * Optional “Total” row amount in the product summary (may differ from `totalAmount` / amount due).
   */
  invoiceTotalRowAmount?: number | null;
  /**
   * Large amount on the right of the “Confirm payment” row (amount due / grand total).
   * Defaults to `totalAmount` when omitted.
   */
  paymentConfirmAmount?: number | null;
  /** Linked job numbers from invoice view (`jobs[].number`, comma-separated). */
  jobNumber?: string;
  /** Invoice PDF from view API (`pdf.url`, `pdf.size`). */
  pdf?: InvoicePdfAttachment;
  /**
   * Saved Client Hub line visibility for this invoice (detail view read-only).
   * When omitted, the client-view preview assumes all options are visible.
   */
  clientHubVisibility?: ClientViewVisibility;
  /** Whether the invoice has active receipt vouchers (from view endpoint). */
  hasReceiptVouchers?: boolean;
}

/** URL-synced filters for `GET …/member/invoices`. */
export interface InvoicesFilters {
  search: string;
  dueDate: InvoiceDatePeriodFilter;
  issuedDate: InvoiceDatePeriodFilter;
  status: string[];
}

/**
 * Optional overview counts from GET `…/member/invoices` (`stats` on the payload).
 */
export interface InvoicesListOverviewStats {
  past_due: number;
  sent_not_due: number;
  draft: number;
  awaiting_all: number;
  paid: number;
  bad_debt: number;
  verified: number;
  partially_paid: number;
  canceled: number;
}
