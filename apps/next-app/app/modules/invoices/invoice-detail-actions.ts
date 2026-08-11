export type InvoiceDetailActionId =
  | 'send_invoice'
  | 'create_similar'
  | 'download_pdf'
  | 'edit'
  | 'delete'
  | 'collect_payment'
  | 'cancel_invoice'

export type InvoiceDetailActionGroup =
  | 'draft'
  | 'awaiting_payment'
  | 'paid'
  | 'bad_debt'
  | 'verified'
  | 'partially_paid'
  | 'canceled'
  | 'unknown'

export interface InvoiceDetailActionGroupConfig {
  primaryAction: InvoiceDetailActionId | null
  moreActions: InvoiceDetailActionId[]
}

export const invoiceDetailActionLabelKey: Record<InvoiceDetailActionId, string> = {
  send_invoice: 'invoices.details.sendInvoice',
  create_similar: 'invoices.details.createSimilar',
  download_pdf: 'invoices.details.downloadPdf',
  edit: 'invoices.details.edit',
  delete: 'invoices.details.delete',
  collect_payment: 'invoices.details.collectPayment',
  cancel_invoice: 'invoices.details.cancelInvoice',
}

const SEND_INVOICE = 'send_invoice' as const
const CREATE_SIMILAR = 'create_similar' as const
const DOWNLOAD_PDF = 'download_pdf' as const
const EDIT = 'edit' as const
const DELETE = 'delete' as const
const COLLECT_PAYMENT = 'collect_payment' as const
const CANCEL_INVOICE = 'cancel_invoice' as const

const ACTION_GROUPS: Record<
  Exclude<InvoiceDetailActionGroup, 'unknown'>,
  InvoiceDetailActionGroupConfig
> = {
  draft: {
    primaryAction: COLLECT_PAYMENT,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, DOWNLOAD_PDF, EDIT, DELETE],
  },
  awaiting_payment: {
    primaryAction: COLLECT_PAYMENT,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, DOWNLOAD_PDF, CANCEL_INVOICE],
  },
  paid: {
    primaryAction: DOWNLOAD_PDF,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, CANCEL_INVOICE],
  },
  partially_paid: {
    primaryAction: COLLECT_PAYMENT,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, DOWNLOAD_PDF, CANCEL_INVOICE],
  },
  verified: {
    primaryAction: COLLECT_PAYMENT,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, DOWNLOAD_PDF, CANCEL_INVOICE],
  },
  canceled: {
    primaryAction: CREATE_SIMILAR,
    moreActions: [SEND_INVOICE, DOWNLOAD_PDF],
  },
  bad_debt: {
    primaryAction: CREATE_SIMILAR,
    moreActions: [SEND_INVOICE, DOWNLOAD_PDF],
  },
}

const EMPTY_GROUP: InvoiceDetailActionGroupConfig = {
  primaryAction: null,
  moreActions: [],
}

export function getInvoiceDetailActionGroup(
  group: InvoiceDetailActionGroup,
): InvoiceDetailActionGroupConfig {
  if (group === 'unknown') return EMPTY_GROUP
  return ACTION_GROUPS[group]
}

function normalizedLabel(statusLabel?: string): string {
  return (statusLabel ?? '').trim().toLowerCase().replace(/_/g, ' ')
}

function isBadDebtLabel(label: string): boolean {
  return (
    label.includes('bad debt') ||
    label.includes('baddebt') ||
    label.includes('ديون معدومة') ||
    label.includes('معدومة')
  )
}

function isDraftLabel(label: string): boolean {
  return label.includes('draft') || label.includes('مسودة')
}

function isPartiallyPaidLabel(label: string): boolean {
  return (
    label.includes('partially paid') ||
    label.includes('partiallypaid') ||
    label.includes('جزئي') ||
    label.includes('جزئ')
  )
}

function isVerifiedLabel(label: string): boolean {
  return (
    label.includes('verified') ||
    label.includes('موثق') ||
    label.includes('معتمدة')
  )
}

function isCanceledLabel(label: string): boolean {
  return (
    label.includes('canceled') ||
    label.includes('cancelled') ||
    label.includes('ملغى') ||
    label.includes('ملغاة') ||
    label.includes('ملغي') ||
    label.includes('ملغاه')
  )
}

function isPaidLabel(label: string): boolean {
  return (
    (label.includes('paid') || label.includes('مدفوعة') || label.includes('مدفوع')) &&
    !label.includes('partially') &&
    !label.includes('جزئ')
  )
}

function isAwaitingPaymentLabel(label: string): boolean {
  return (
    label.includes('awaiting') ||
    label.includes('past due') ||
    label.includes('overdue') ||
    label.includes('not yet due') ||
    label.includes('sent') ||
    label.includes('بانتظار') ||
    label.includes('لم تستحق') ||
    label.includes('متأخر') ||
    label.includes('مرسلة')
  )
}

/** Resolves the header action group purely from the invoice status label. */
export function resolveInvoiceDetailActionGroup(
  statusLabel?: string,
): InvoiceDetailActionGroup {
  const label = normalizedLabel(statusLabel)
  if (!label) return 'unknown'
  if (isBadDebtLabel(label)) return 'bad_debt'
  if (isDraftLabel(label)) return 'draft'
  if (isPartiallyPaidLabel(label)) return 'partially_paid'
  if (isVerifiedLabel(label)) return 'verified'
  if (isCanceledLabel(label)) return 'canceled'
  if (isPaidLabel(label)) return 'paid'
  if (isAwaitingPaymentLabel(label)) return 'awaiting_payment'
  return 'unknown'
}
