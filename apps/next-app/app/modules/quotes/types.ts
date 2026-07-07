import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export interface Quote {
  id: string;
  title: string;
  clientName: string;
  location?: string;
  street?: string;
  city?: string;
  province?: string;
  status: StatusBadgeStatus;
  statusValue: string;
  statusKey: number;
  statusLabel: string;
  createdAt: string;
  code?: string;
  amount?: string;
}

export interface QuotesFilters {
  date?: string;
  status?: string[];
  search?: string;
}
