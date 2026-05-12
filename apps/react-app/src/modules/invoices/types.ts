import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";
import type { ClientCustomFieldViewRow } from "@/services/types";

/** Optional product/service line (dummy data or future API). */
export interface InvoiceProductLine {
  title: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceListItem {
  id: number;
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
  clientName: string;
  clientTitle?: string;
  clientId?: number;
  companyName?: string;
  clientStatus: ClientStatus;
  clientStatusKey: number;
  clientStatusLabel: string;
  /** Street, city, province (or API `short_address` / `location`). */
  propertyLine: string;
  /** Display reference e.g. `#1024` */
  invoiceNumberDisplay: string;
  createdAt: string;
  totalAmount: number | null;
  dueDate?: string | null;
  /** When the list/detail API returns `custom_fields`. */
  customFields?: ClientCustomFieldViewRow[];
  /** Contract / disclaimer — when set, detail cards show copy instead of placeholders. */
  clientMessage?: string;
  contractDisclaimerText?: string;
  lineItems?: InvoiceProductLine[];
  subtotalAmount?: number | null;
  discountAmount?: number | null;
  vatAmount?: number | null;
  invoiceBalanceAmount?: number | null;
  accountBalanceAmount?: number | null;
  viewedClientHubAt?: string | null;
  paymentTerms?: string | null;
  paidAt?: string | null;
  salesPerson?: string | null;
  /** Shown next to “Confirm payment” when provided (dummy / future API). */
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
}

/** URL-synced filters for `GET …/member/invoices`. */
export interface InvoicesFilters {
  search: string;
  date: string;
  status: string[];
}
