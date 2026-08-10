import type { RouteConfigMap } from "./types";
import { CalendarPage } from "../modules/calendar/CalendarPage";
import { SettingsPage } from "../modules/settings";
import {
  ClientsPage,
  ClientDetailsPage,
  ClientForm,
  PropertyDetailsPage,
} from "../modules/clients";
import {
  RequestsPage,
  RequestDetailsPage,
  AddRequestForm,
} from "../modules/requests";
import { JobsListPage, JobDetailPage, AddJobForm } from "../modules/jobs";
import {
  AddInvoiceForm,
  InvoicesListPage,
  InvoiceDetailsPage,
} from "../modules/invoices";
import {
  AddQuoteForm,
  QuotesListPage,
  QuoteDetailsPage,
  QuotePdfViewerPage,
  AddTemplateForm,
} from "../modules/quotes";
import { CreditNotesListPage } from "../modules/credit-notes";
import {
  ReceiptVouchersListPage,
  ReceiptVoucherDetailsPage,
  AddReceiptVoucherForm,
} from "../modules/receipt-vouchers";
import { AddMemberForm } from "../modules/settings/components/manageTeam/AddMemberForm";
import { RequestsBookingsFormBuilderRoute } from "../modules/settings/components/requestsBookings/RequestsBookingsFormBuilderRoute";
import NotFound from "../modules/notFound";
import { EmailVerifiedPage } from "@/modules/auth/EmailVerifiedPage";
import { PublicFormPage } from "@/modules/public-forms/PublicFormPage";

export const routeConfig: RouteConfigMap = {
  home: {
    component: null,
    path: "/",
    privileges: true,
    to: () => "/",
  },
  publicForm: {
    component: <PublicFormPage />,
    path: "/forms/:uuid",
    to: ({ uuid }: { uuid: string }) => `/forms/${uuid}`,
  },
  calendar: {
    component: <CalendarPage />,
    path: "/calendar",
    privileges: true,
    to: () => "/calendar",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "calendar.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "calendar.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.calendar" }),
    sideBarActiveState: "calendar",
  },
  clients: {
    component: <ClientsPage />,
    path: "/clients",
    privileges: true,
    to: () => "/clients",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "clients.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "clients.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.clients" }),
    sideBarActiveState: "clients",
  },
  requests: {
    component: <RequestsPage />,
    path: "/requests",
    privileges: true,
    to: () => "/requests",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "requests.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "requests.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.requests" }),
    sideBarActiveState: "requests",
  },
  jobs: {
    component: <JobsListPage />,
    path: "/jobs",
    privileges: true,
    to: () => "/jobs",
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: "jobs.title" }) }],
    title: (intl) => intl.formatMessage({ id: "jobs.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.jobs" }),
    sideBarActiveState: "jobs",
  },
  quotes: {
    component: <QuotesListPage />,
    path: "/quotes",
    privileges: true,
    to: () => "/quotes",
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: "quotes.title" }) }],
    title: (intl) => intl.formatMessage({ id: "quotes.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.quotes" }),
    sideBarActiveState: "quotes",
  },
  quoteDetail: {
    component: <QuoteDetailsPage />,
    path: "/quotes/:quoteId",
    privileges: true,
    to: ({ quoteId }: { quoteId: string | number }) => `/quotes/${quoteId}`,
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: "quotes.title" }) }],
    title: (intl) => intl.formatMessage({ id: "quotes.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.quotes" }),
    sideBarActiveState: "quotes",
  },
  quotePdf: {
    component: <QuotePdfViewerPage />,
    path: "/quotes/:quoteId/pdf",
    privileges: true,
    to: ({ quoteId }: { quoteId: string | number }) =>
      `/quotes/${quoteId}/pdf`,
  },
  quoteAdd: {
    component: <AddQuoteForm />,
    path: "/quotes/new",
    privileges: true,
    to: () => "/quotes/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "quotes.form.pageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "quotes.form.pageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.quotes" }),
    sideBarActiveState: "quotes",
  },
  quoteEdit: {
    component: <AddQuoteForm />,
    path: "/quotes/:quoteId/edit",
    privileges: true,
    to: ({ quoteId }: { quoteId: string | number }) =>
      `/quotes/${quoteId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "quotes.form.pageTitleEdit" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "quotes.form.pageTitleEdit" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.quotes" }),
    sideBarActiveState: "quotes",
  },
  quoteTemplateEdit: {
    component: <AddTemplateForm />,
    path: "/quotes/templates/:templateId",
    privileges: true,
    to: ({ templateId }: { templateId: string | number }) =>
      `/quotes/templates/${templateId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "quotes.templates.editTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "quotes.templates.editTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.quotes" }),
    sideBarActiveState: "quotes",
  },
  invoices: {
    component: <InvoicesListPage />,
    path: "/invoices",
    privileges: true,
    to: () => "/invoices",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "invoices.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "invoices.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.invoices" }),
    sideBarActiveState: "invoices",
  },
  invoiceDetail: {
    component: <InvoiceDetailsPage />,
    path: "/invoices/:invoiceId",
    privileges: true,
    to: ({ invoiceId }: { invoiceId: string | number }) =>
      `/invoices/${invoiceId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "invoices.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "invoices.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.invoices" }),
    sideBarActiveState: "invoices",
  },
  invoiceAdd: {
    component: <AddInvoiceForm />,
    path: "/invoices/new",
    privileges: true,
    to: () => "/invoices/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "invoices.form.pageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "invoices.form.pageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.invoices" }),
    sideBarActiveState: "invoices",
  },
  invoiceEdit: {
    component: <AddInvoiceForm />,
    path: "/invoices/:invoiceId/edit",
    privileges: true,
    to: ({ invoiceId }: { invoiceId: string | number }) =>
      `/invoices/${invoiceId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "invoices.form.editPageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "invoices.form.editPageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.invoices" }),
    sideBarActiveState: "invoices",
  },
  creditNotes: {
    component: <CreditNotesListPage />,
    path: "/credit-notes",
    privileges: true,
    to: () => "/credit-notes",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "sidebar.creditNotes" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "sidebar.creditNotes" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.creditNotes" }),
    sideBarActiveState: "sales",
  },
  receiptVouchers: {
    component: <ReceiptVouchersListPage />,
    path: "/receipt-vouchers",
    privileges: true,
    to: () => "/receipt-vouchers",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "sidebar.receiptVouchers" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sideBarActiveState: "sales",
  },
  receiptVoucherDetail: {
    component: <ReceiptVoucherDetailsPage />,
    path: "/receipt-vouchers/:voucherId",
    privileges: true,
    to: ({ voucherId }: { voucherId: string | number }) =>
      `/receipt-vouchers/${voucherId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "sidebar.receiptVouchers" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sideBarActiveState: "sales",
  },
  receiptVoucherAdd: {
    component: <AddReceiptVoucherForm />,
    path: "/receipt-vouchers/new",
    privileges: true,
    to: () => "/receipt-vouchers/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "receiptVouchers.form.pageTitleNew" }) },
    ],
    title: (intl) =>
      intl.formatMessage({ id: "receiptVouchers.form.pageTitleNew" }),
    sidebarTitle: (intl) =>
      intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sideBarActiveState: "sales",
  },
  receiptVoucherEdit: {
    component: <AddReceiptVoucherForm />,
    path: "/receipt-vouchers/:voucherId/edit",
    privileges: true,
    to: ({ voucherId }: { voucherId: string | number }) =>
      `/receipt-vouchers/${voucherId}/edit`,
    fullTitle: (intl) => [
      {
        name: intl.formatMessage({ id: "receiptVouchers.form.pageTitleEdit" }),
      },
    ],
    title: (intl) =>
      intl.formatMessage({ id: "receiptVouchers.form.pageTitleEdit" }),
    sidebarTitle: (intl) =>
      intl.formatMessage({ id: "sidebar.receiptVouchers" }),
    sideBarActiveState: "sales",
  },
  jobAdd: {
    component: <AddJobForm />,
    path: "/jobs/new",
    privileges: true,
    to: () => "/jobs/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "jobs.form.pageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "jobs.form.pageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.jobs" }),
    sideBarActiveState: "jobs",
  },
  jobEdit: {
    component: <AddJobForm />,
    path: "/jobs/:jobId/edit",
    privileges: true,
    to: ({ jobId }: { jobId: string | number }) => `/jobs/${jobId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "jobs.form.editPageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "jobs.form.editPageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.jobs" }),
    sideBarActiveState: "jobs",
  },
  jobDetail: {
    component: <JobDetailPage />,
    path: "/jobs/:jobId",
    privileges: true,
    to: ({ jobId }: { jobId: string | number }) => `/jobs/${jobId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "jobs.detail.pageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "jobs.detail.pageTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.jobs" }),
    sideBarActiveState: "jobs",
  },
  requestDetails: {
    component: <RequestDetailsPage />,
    path: "/requests/:requestId",
    privileges: true,
    to: ({ requestId }: { requestId: string | number }) =>
      `/requests/${requestId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "requests.details.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "requests.details.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.requests" }),
    sideBarActiveState: "requests",
  },
  requestAdd: {
    component: <AddRequestForm />,
    path: "/requests/new",
    privileges: true,
    to: () => "/requests/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "addRequest.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "addRequest.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.requests" }),
    sideBarActiveState: "requests",
  },
  requestEdit: {
    component: <AddRequestForm />,
    path: "/requests/:requestId/edit",
    privileges: true,
    to: ({ requestId }: { requestId: string | number }) =>
      `/requests/${requestId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "addRequest.editTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "addRequest.editTitle" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.requests" }),
    sideBarActiveState: "requests",
  },
  clientAdd: {
    component: <ClientForm />,
    path: "/clients/new",
    privileges: true,
    to: () => "/clients/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "addClient.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "addClient.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.clients" }),
    sideBarActiveState: "clients",
  },
  clientDetails: {
    component: <ClientDetailsPage />,
    path: "/clients/:clientId",
    privileges: true,
    to: ({ clientId }: { clientId: string | number }) => `/clients/${clientId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "client.details.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "client.details.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.clients" }),
    sideBarActiveState: "clients",
  },
  propertyDetails: {
    component: <PropertyDetailsPage />,
    path: "/clients/:clientId/properties/:propertyId",
    privileges: true,
    to: ({
      clientId,
      propertyId,
    }: {
      clientId: string | number;
      propertyId: string | number;
    }) => `/clients/${clientId}/properties/${propertyId}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "property.details.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "property.details.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.clients" }),
    sideBarActiveState: "clients",
  },
  clientEdit: {
    component: <ClientForm />,
    path: "/clients/:clientId/edit",
    privileges: true,
    to: ({ clientId }: { clientId: string | number }) =>
      `/clients/${clientId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "editClient.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "editClient.title" }),
    sidebarTitle: (intl) => intl.formatMessage({ id: "sidebar.clients" }),
    sideBarActiveState: "clients",
  },
  manageTeamAdd: {
    component: <AddMemberForm />,
    path: "/settings/manage-team/new",
    privileges: true,
    to: () => "/settings/manage-team/new",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "addMember.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "addMember.title" }),
    sideBarActiveState: "settings",
  },
  manageTeamEdit: {
    component: <AddMemberForm />,
    path: "/settings/manage-team/:memberId/edit",
    privileges: true,
    to: ({ memberId }: { memberId: string | number }) =>
      `/settings/manage-team/${memberId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "editMember.title" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "editMember.title" }),
    sideBarActiveState: "settings",
  },
  requestsBookingsFormBuilder: {
    component: <RequestsBookingsFormBuilderRoute />,
    path: "/settings/requests-bookings/forms/:formId/edit",
    privileges: true,
    to: ({ formId }: { formId: string | number }) =>
      `/settings/requests-bookings/forms/${formId}/edit`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "settings.requestsBookings.pageTitle" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "settings.requestsBookings.pageTitle" }),
    sideBarActiveState: "settings",
  },
  settings: {
    component: <SettingsPage />,
    path: "/settings",
    privileges: true,
    to: () => "/settings",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "page.settings" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "page.settings" }),
  },
  emailVerified: {
    component: <EmailVerifiedPage />,
    path: "/user_confirmation/done",
    privileges: true,
    to: () => "/user_confirmation/done",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "emailVerified.title" }) },
    ],
  },
  notFound: {
    component: <NotFound />,
    path: "*",
    privileges: true,
    to: () => "/404",
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: "page.notFound" }) },
    ],
    title: (intl) => intl.formatMessage({ id: "page.notFound" }),
  },
};
