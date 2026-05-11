import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";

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
}

/** URL-synced filters for `GET …/member/invoices`. */
export interface InvoicesFilters {
  search: string;
  date: string;
  status: string[];
}
