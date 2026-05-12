/**
 * Static invoice rows for list + detail UI when the backend list is empty or unavailable.
 * Set `USE_DUMMY_INVOICES` to `false` to always use the live API.
 */

import type { ClientCustomFieldViewRow } from "@/services/types";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";
import { InvoiceStatusEnum } from "./invoice-status";
import type { InvoiceListItem } from "./types";

export const USE_DUMMY_INVOICES = true;

const cf = (
  id: number,
  title: string,
  type_key: string,
  value: ClientCustomFieldViewRow["value"],
): ClientCustomFieldViewRow => ({
  id,
  title,
  type_key,
  options: [],
  value,
});

export const DUMMY_INVOICES_MASTER: InvoiceListItem[] = [
  {
    id: 1001,
    status: "pending",
    statusKey: InvoiceStatusEnum.Sent,
    statusLabel: "On hold",
    clientName: "Mohamed Ali",
    clientTitle: "Mr.",
    clientId: 501,
    companyName: undefined,
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "El Sheikh Zayed City, Giza Governorate",
    invoiceNumberDisplay: "#7865674",
    createdAt: "Apr 1, 2026",
    dueDate: "Apr 30, 2026",
    totalAmount: 9599,
    clientMessage:
      "Please coordinate access with the building security desk at least 24 hours before the visit.",
    contractDisclaimerText:
      "Standard terms apply. Late payments may incur fees as described in the master service agreement.",
    lineItems: [
      {
        title: "Assessment visit",
        description:
          "Organize a meeting to discuss milestones and next steps for the project, ensuring alignment between stakeholders and clear communication of expectations.",
        quantity: 20,
        unitPrice: 234,
        lineTotal: 8900,
      },
    ],
    subtotalAmount: 8900,
    discountAmount: 900,
    vatAmount: 40,
    invoiceTotalRowAmount: 80,
    paymentConfirmAmount: 9599,
    invoiceBalanceAmount: 0,
    accountBalanceAmount: 0,
    viewedClientHubAt: "Apr 3, 2026",
    paymentTerms: "Net 30",
    paidAt: null,
    salesPerson: "Sara Ahmed",
    confirmPaymentDateLabel: "Apr 25, 2026",
    customFields: [
      cf(1, "PO number", "text", "PO-2026-8841"),
      cf(2, "Cost center", "text", "CC-ZY-14"),
      cf(3, "Requires printed copy", "boolean", true),
    ],
  },
  {
    id: 1002,
    status: "new",
    statusKey: InvoiceStatusEnum.Sent,
    statusLabel: "Sent",
    clientName: "Emily Brown",
    clientTitle: "Ms.",
    clientId: 502,
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "New Cairo, Cairo Governorate",
    invoiceNumberDisplay: "#12045",
    createdAt: "Mar 18, 2026",
    dueDate: "Apr 17, 2026",
    totalAmount: 15420.75,
    lineItems: [
      {
        title: "Annual maintenance package",
        description: "Scheduled visits, priority support line, and consumables as listed in schedule A.",
        quantity: 1,
        unitPrice: 15420.75,
        lineTotal: 15420.75,
      },
    ],
    subtotalAmount: 16000,
    discountAmount: 579.25,
    vatAmount: 0,
    invoiceBalanceAmount: 15420.75,
    accountBalanceAmount: null,
    paymentTerms: "Due on receipt",
    salesPerson: "Omar Hassan",
    customFields: [cf(4, "Warranty reference", "text", "WR-9982")],
  },
  {
    id: 1003,
    status: "overdue",
    statusKey: InvoiceStatusEnum.Overdue,
    statusLabel: "Overdue",
    clientName: "Green Valley LLC",
    clientId: 503,
    companyName: "Green Valley LLC",
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "6th of October City, Giza",
    invoiceNumberDisplay: "#99201",
    createdAt: "Jan 10, 2026",
    dueDate: "Feb 9, 2026",
    totalAmount: 3200,
    subtotalAmount: 3200,
    discountAmount: 0,
    vatAmount: 0,
    invoiceBalanceAmount: 3200,
    accountBalanceAmount: 0,
    paymentTerms: "Net 15",
    salesPerson: "Layla Mostafa",
  },
  {
    id: 1004,
    status: "converted",
    statusKey: InvoiceStatusEnum.Paid,
    statusLabel: "Paid",
    clientName: "Nile Trading Co.",
    clientId: 504,
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Alexandria, Smouha",
    invoiceNumberDisplay: "#44002",
    createdAt: "Feb 2, 2026",
    dueDate: "Mar 4, 2026",
    totalAmount: 0,
    paidAt: "Feb 28, 2026",
    paymentTerms: "Net 30",
    salesPerson: "Sara Ahmed",
  },
  {
    id: 1005,
    status: "assessment_complete",
    statusKey: InvoiceStatusEnum.Partial,
    statusLabel: "Partially paid",
    clientName: "City Apartments",
    clientId: 505,
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Maadi, Cairo",
    invoiceNumberDisplay: "#55100",
    createdAt: "Apr 8, 2026",
    dueDate: "May 8, 2026",
    totalAmount: 2100,
    subtotalAmount: 4200,
    discountAmount: 0,
    vatAmount: 0,
    invoiceBalanceAmount: 2100,
    accountBalanceAmount: 500,
    paymentTerms: "50% deposit",
    salesPerson: "Omar Hassan",
  },
  {
    id: 1006,
    status: "pending",
    statusKey: InvoiceStatusEnum.Draft,
    statusLabel: "Draft",
    clientName: "Delta Workshop",
    clientId: 506,
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Obour City, Qalyubia",
    invoiceNumberDisplay: "#66120",
    createdAt: "Apr 10, 2026",
    dueDate: null,
    totalAmount: 980,
    subtotalAmount: 980,
    discountAmount: 0,
    vatAmount: 0,
    invoiceBalanceAmount: 980,
    accountBalanceAmount: null,
    paymentTerms: "Net 30",
    salesPerson: "Layla Mostafa",
  },
  {
    id: 1007,
    status: "new",
    statusKey: InvoiceStatusEnum.Sent,
    statusLabel: "Sent",
    clientName: "Horizon Schools",
    clientId: 507,
    companyName: "Horizon Schools",
    clientStatus: clientBadgeStatus(1, "Active"),
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Sheikh Zayed, Giza",
    invoiceNumberDisplay: "#77331",
    createdAt: "Apr 11, 2026",
    dueDate: "May 11, 2026",
    totalAmount: 45200,
    lineItems: [
      {
        title: "Campus HVAC inspection",
        description: "Full walkthrough of mechanical rooms and rooftop units with written report.",
        quantity: 2,
        unitPrice: 22600,
        lineTotal: 45200,
      },
    ],
    subtotalAmount: 45200,
    discountAmount: 0,
    vatAmount: 0,
    invoiceBalanceAmount: 45200,
    accountBalanceAmount: 12000,
    paymentTerms: "Net 45",
    salesPerson: "Sara Ahmed",
  },
];

const DUMMY_PER_PAGE = 3;

function filterDummyRows(
  params: { search?: string; date?: string; status?: number[] } | undefined,
): InvoiceListItem[] {
  let rows = [...DUMMY_INVOICES_MASTER];
  const p = params ?? {};
  const q = p.search?.trim().toLowerCase();
  if (q) {
    rows = rows.filter(
      (inv) =>
        inv.clientName.toLowerCase().includes(q) ||
        (inv.companyName?.toLowerCase().includes(q) ?? false) ||
        inv.invoiceNumberDisplay.toLowerCase().includes(q) ||
        String(inv.id).includes(q),
    );
  }
  if (p.date?.trim()) {
    const d = p.date.trim();
    rows = rows.filter(
      (inv) =>
        inv.createdAt.includes(d) ||
        (inv.dueDate?.includes(d) ?? false),
    );
  }
  if (p.status?.length) {
    const set = new Set(p.status);
    rows = rows.filter((inv) => set.has(inv.statusKey));
  }
  return rows;
}

export function getDummyInvoicesPage(params?: {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
}): {
  data: InvoiceListItem[];
  meta: {
    current_page: number;
    last_page: number;
    limit: number;
    total: number;
  };
} {
  const page = Math.max(1, params?.page ?? 1);
  const filtered = filterDummyRows(params);
  const total = filtered.length;
  const last_page = Math.max(1, Math.ceil(total / DUMMY_PER_PAGE) || 1);
  const start = (page - 1) * DUMMY_PER_PAGE;
  const data = filtered.slice(start, start + DUMMY_PER_PAGE);
  return {
    data,
    meta: {
      current_page: page,
      last_page,
      limit: DUMMY_PER_PAGE,
      total,
    },
  };
}

export function getDummyInvoiceById(id: number): InvoiceListItem | null {
  return DUMMY_INVOICES_MASTER.find((inv) => inv.id === id) ?? null;
}
