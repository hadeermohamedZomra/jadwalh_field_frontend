import type { StatusPillVariant } from '@/app/components/StatusPill'

export interface InvoiceClientView {
  quantities: boolean
  unit_prices: boolean
  line_item_totals: boolean
  account_balance: boolean
  late_stamp: boolean
}

export interface InvoiceDetailLineItem {
  id: string
  name: string
  description?: string
  service_date?: string
  qty: number
  unit_price: number
  line_total: number
  qty_formatted?: string
  unit_price_formatted?: string
  line_total_formatted?: string
}

export interface InvoiceDetailTax {
  label?: string
  rate?: number
  amount: number
  amount_formatted?: string
}

export interface InvoiceDetailFee {
  label: string
  amount: number
  amount_formatted?: string
}

export interface InvoiceDetailFinancial {
  subtotal: number
  discount?: number
  tax?: InvoiceDetailTax
  fees?: InvoiceDetailFee[]
  total: number
  account_balance?: number
  subtotal_formatted?: string
  discount_formatted?: string
  tax_formatted?: string
  total_formatted?: string
  account_balance_formatted?: string
}

export interface InvoiceDetail {
  uuid: string
  invoice_number: number
  title?: string
  status_key: number
  status_value: string
  is_past_due: boolean
  client: {
    full_name: string
    address: string
    phone: string
  }
  issued_at?: string
  due_at?: string
  line_items: InvoiceDetailLineItem[]
  financial: InvoiceDetailFinancial
  client_view: InvoiceClientView
  client_message?: string
  contract_disclaimer?: string
}

/** Invoice status_key: 1 Past due · 2 Not yet due / Sent · 3 Draft · 4 Paid · 5 Bad debt */
export const INVOICE_STATUS_KEY = {
  PastDue: 1,
  Sent: 2,
  Draft: 3,
  Paid: 4,
  BadDebt: 5,
} as const

export const invoiceStatusVariantMap: Record<number, StatusPillVariant> = {
  [INVOICE_STATUS_KEY.PastDue]: 'danger',
  [INVOICE_STATUS_KEY.Sent]: 'info',
  [INVOICE_STATUS_KEY.Draft]: 'warning',
  [INVOICE_STATUS_KEY.Paid]: 'success',
  [INVOICE_STATUS_KEY.BadDebt]: 'neutral',
}

const INVOICE_STATUS_LABEL_TO_KEY: Record<string, number> = {
  'past due': 1,
  past_due: 1,
  pastdue: 1,
  overdue: 1,
  متأخر: 1,
  'متأخرة': 1,
  sent: 2,
  awaiting: 2,
  'not yet due': 2,
  not_yet_due: 2,
  'بانتظار الدفع': 2,
  'لم تستحق بعد': 2,
  مرسلة: 2,
  draft: 3,
  مسودة: 3,
  paid: 4,
  مدفوعة: 4,
  مدفوع: 4,
  'bad debt': 5,
  bad_debt: 5,
  baddebt: 5,
  'دين معدوم': 5,
}

export function invoiceStatusI18nKey(statusKey: number): string {
  switch (statusKey) {
    case INVOICE_STATUS_KEY.PastDue:
      return 'invoices.details.statusPastDue'
    case INVOICE_STATUS_KEY.Sent:
      return 'invoices.details.statusSent'
    case INVOICE_STATUS_KEY.Paid:
      return 'invoices.details.statusPaid'
    case INVOICE_STATUS_KEY.BadDebt:
      return 'invoices.details.statusBadDebt'
    case INVOICE_STATUS_KEY.Draft:
    default:
      return 'invoices.details.statusDraft'
  }
}

export function resolveInvoiceStatusKey(input: {
  status_key?: unknown
  status?: unknown
  status_value?: unknown
  is_past_due?: unknown
}): number {
  const fromKey = coerceNum(input.status_key)
  if (fromKey >= 1 && fromKey <= 5) return fromKey

  const statusObj = asRecord(input.status)
  if (statusObj) {
    const nestedKey = coerceNum(statusObj.key ?? statusObj.status_key)
    if (nestedKey >= 1 && nestedKey <= 5) return nestedKey

    const nestedLabel = coerceStr(statusObj.value ?? statusObj.status_value)
    if (nestedLabel) {
      const fromNested = resolveInvoiceStatusKeyFromLabel(nestedLabel)
      if (fromNested != null) return fromNested
    }
  }

  for (const raw of [input.status, input.status_value]) {
    if (typeof raw !== 'string' || !raw.trim()) continue
    const fromLabel = resolveInvoiceStatusKeyFromLabel(raw.trim())
    if (fromLabel != null) return fromLabel
  }

  if (coerceBool(input.is_past_due)) return INVOICE_STATUS_KEY.PastDue

  return INVOICE_STATUS_KEY.Draft
}

function resolveInvoiceStatusKeyFromLabel(trimmed: string): number | null {
  if (trimmed in INVOICE_STATUS_LABEL_TO_KEY) {
    return INVOICE_STATUS_LABEL_TO_KEY[trimmed]!
  }
  const normalized = trimmed.toLowerCase().replace(/_/g, ' ')
  const compact = normalized.replace(/\s+/g, '')
  if (normalized in INVOICE_STATUS_LABEL_TO_KEY) {
    return INVOICE_STATUS_LABEL_TO_KEY[normalized]!
  }
  if (compact in INVOICE_STATUS_LABEL_TO_KEY) {
    return INVOICE_STATUS_LABEL_TO_KEY[compact]!
  }
  return null
}

export function resolveInvoiceStatusValue(input: {
  status?: unknown
  status_value?: unknown
}): string {
  const fromFlat = coerceStr(input.status_value)
  if (fromFlat) return fromFlat

  const statusObj = asRecord(input.status)
  if (statusObj) {
    return coerceStr(statusObj.value ?? statusObj.status_value) ?? ''
  }

  return coerceStr(input.status) ?? ''
}

export const DEFAULT_INVOICE_CLIENT_VIEW: InvoiceClientView = {
  quantities: true,
  unit_prices: true,
  line_item_totals: true,
  account_balance: true,
  late_stamp: true,
}

function pickClientViewBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (v === 1 || v === '1' || v === true || v === 'true') return true
  if (v === 0 || v === '0' || v === false || v === 'false') return false
  return fallback
}

export function mapInvoiceClientView(raw: unknown): InvoiceClientView {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_INVOICE_CLIENT_VIEW }
  }
  const o = raw as Record<string, unknown>
  const d = DEFAULT_INVOICE_CLIENT_VIEW
  return {
    quantities: pickClientViewBool(o.quantities, d.quantities),
    unit_prices: pickClientViewBool(
      o.unit_prices ?? o.unitPrices,
      d.unit_prices,
    ),
    line_item_totals: pickClientViewBool(
      o.line_item_totals ?? o.lineTotals ?? o.line_totals,
      d.line_item_totals,
    ),
    account_balance: pickClientViewBool(
      o.account_balance ?? o.accountBalance,
      d.account_balance,
    ),
    late_stamp: pickClientViewBool(o.late_stamp ?? o.lateStamp, d.late_stamp),
  }
}

export function roundMoney2(n: number): number {
  return Math.round(n * 100) / 100
}

/**
 * Validates Subtotal − Discount + Tax + Fees = Total within 0.01.
 * Returns true when consistent (or when values are missing / non-finite).
 */
export function validateInvoiceTotals(
  financial: InvoiceDetailFinancial,
): boolean {
  const subtotal = financial.subtotal
  const discount = financial.discount ?? 0
  const tax = financial.tax?.amount ?? 0
  const fees = (financial.fees ?? []).reduce(
    (sum, fee) => sum + (Number.isFinite(fee.amount) ? fee.amount : 0),
    0,
  )
  const total = financial.total

  if (
    !Number.isFinite(subtotal) ||
    !Number.isFinite(discount) ||
    !Number.isFinite(tax) ||
    !Number.isFinite(fees) ||
    !Number.isFinite(total)
  ) {
    return false
  }

  const expected = roundMoney2(subtotal - discount + tax + fees)
  const actual = roundMoney2(total)
  return Math.abs(expected - actual) <= 0.01
}

function coerceNum(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

function coerceBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v === 1
  if (typeof v === 'string') return v === '1' || v === 'true'
  return false
}

function coerceStr(v: unknown): string | undefined {
  if (typeof v === 'string' && v.trim()) return v.trim()
  return undefined
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null
}

function formatAddress(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim()
  if (!raw || typeof raw !== 'object') return ''
  const a = raw as Record<string, unknown>
  return [a.street, a.city, a.province, a.short_address]
    .map(coerceStr)
    .filter(Boolean)
    .join(', ')
}

function mapFees(raw: unknown): InvoiceDetailFee[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const fees: InvoiceDetailFee[] = []
  for (const item of raw) {
    const row = asRecord(item)
    if (!row) continue
    const label =
      coerceStr(row.label ?? row.name ?? row.title ?? row.description) ?? ''
    if (!label) continue
    fees.push({
      label,
      amount: coerceNum(row.amount ?? row.value ?? row.total),
      amount_formatted: coerceStr(
        row.amount_formatted ?? row.formatted ?? row.display,
      ),
    })
  }
  return fees.length > 0 ? fees : undefined
}

function mapTax(
  raw: Record<string, unknown>,
  taxAmount: number,
  taxFormatted?: string,
): InvoiceDetailTax | undefined {
  const taxObj =
    asRecord(raw.tax) ??
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    null

  if (taxAmount <= 0 && !taxObj && !taxFormatted) return undefined

  const label =
    coerceStr(taxObj?.label ?? taxObj?.name ?? raw.tax_label ?? raw.tax_name) ??
    undefined
  const rateRaw = taxObj?.rate ?? raw.tax_rate
  const rate =
    rateRaw != null && Number.isFinite(coerceNum(rateRaw))
      ? coerceNum(rateRaw)
      : undefined

  return {
    label,
    rate: rate != null && rate > 0 ? rate : undefined,
    amount: taxAmount,
    amount_formatted:
      taxFormatted ??
      coerceStr(taxObj?.amount_formatted ?? taxObj?.formatted),
  }
}

export function mapInvoiceDetail(raw: Record<string, unknown>): InvoiceDetail {
  const clientStr = typeof raw.client === 'string' ? raw.client : undefined
  const clientRaw = (
    typeof raw.client === 'object' && raw.client ? raw.client : {}
  ) as Record<string, unknown>
  const addressFromClient =
    formatAddress(clientRaw.address) ||
    formatAddress(clientRaw.billing_address) ||
    coerceStr(clientRaw.property_line) ||
    ''
  const addressFromRoot =
    formatAddress(raw.address) ||
    formatAddress(raw.billing_address) ||
    coerceStr(raw.property_line) ||
    ''

  const phone =
    coerceStr(
      clientRaw.phone ??
        clientRaw.mobile ??
        clientRaw.phone_number ??
        raw.phone ??
        raw.mobile,
    ) ?? ''

  const rawLineItems = (raw.line_items ??
    raw.items ??
    raw.products ??
    raw.services ??
    []) as Record<string, unknown>[]

  const discountRaw =
    raw.total_discount ?? raw.discount ?? raw.discount_amount ?? raw.discountAmount
  const discount =
    discountRaw != null && coerceNum(discountRaw) > 0
      ? coerceNum(discountRaw)
      : undefined

  const taxAmount = coerceNum(
    raw.total_tax ?? raw.tax_amount ?? asRecord(raw.tax)?.amount ?? raw.tax,
  )

  const statusKey = resolveInvoiceStatusKey({
    status_key: raw.status_key,
    status: raw.status,
    status_value: raw.status_value,
    is_past_due: raw.is_past_due ?? raw.isPastDue ?? raw.past_due,
  })
  const statusValue = resolveInvoiceStatusValue({
    status: raw.status,
    status_value: raw.status_value,
  })

  const isPastDue =
    coerceBool(raw.is_past_due ?? raw.isPastDue ?? raw.past_due) ||
    statusKey === INVOICE_STATUS_KEY.PastDue

  const accountBalanceRaw =
    raw.account_balance ??
    raw.accountBalance ??
    clientRaw.account_balance ??
    clientRaw.accountBalance
  const accountBalance =
    accountBalanceRaw != null && Number.isFinite(coerceNum(accountBalanceRaw))
      ? coerceNum(accountBalanceRaw)
      : undefined

  const taxFormatted = coerceStr(
    raw.tax_formatted ?? raw.total_tax_formatted ?? raw.tax_amount_formatted,
  )

  return {
    uuid: coerceStr(raw.uuid) ?? '',
    invoice_number: coerceNum(
      raw.invoice_number ?? raw.number ?? raw.ref_code ?? raw.refCode,
    ),
    title: coerceStr(raw.title ?? raw.service_name ?? raw.serviceName),
    status_key: statusKey,
    status_value: statusValue,
    is_past_due: isPastDue,
    client: {
      full_name:
        clientStr ??
        coerceStr(
          clientRaw.full_name ??
            clientRaw.fullName ??
            `${clientRaw.first_name ?? ''} ${clientRaw.last_name ?? ''}`,
        ) ??
        '',
      address: addressFromRoot || addressFromClient,
      phone,
    },
    issued_at: coerceStr(
      raw.issued_at ??
        raw.issued_on ??
        raw.issue_date ??
        raw.issued_date ??
        raw.created_at,
    ),
    due_at: coerceStr(
      raw.due_at ?? raw.due_on ?? raw.due_date ?? raw.dueDate,
    ),
    line_items: rawLineItems.map((item: Record<string, unknown>) => ({
      id: String(item.id ?? item.uuid ?? ''),
      name:
        coerceStr(item.name ?? item.title ?? item.product_name ?? item.service) ??
        '',
      description: coerceStr(item.description),
      service_date: coerceStr(
        item.service_date ??
          item.serviceDate ??
          item.date_of_service ??
          item.date,
      ),
      qty: coerceNum(item.qty ?? item.quantity),
      unit_price: coerceNum(
        item.unit_price ?? item.unitPrice ?? item.unit_cost ?? item.cost,
      ),
      line_total: coerceNum(
        item.line_total ??
          item.lineTotal ??
          item.total ??
          item.amount ??
          item.line_item_totals,
      ),
      qty_formatted: coerceStr(item.qty_formatted ?? item.quantity_formatted),
      unit_price_formatted: coerceStr(
        item.unit_price_formatted ?? item.unitPriceFormatted,
      ),
      line_total_formatted: coerceStr(
        item.line_total_formatted ??
          item.lineTotalFormatted ??
          item.total_formatted,
      ),
    })),
    financial: {
      subtotal: coerceNum(raw.subtotal ?? raw.sub_total),
      discount,
      tax: mapTax(raw, taxAmount, taxFormatted),
      fees: mapFees(raw.fees ?? raw.additional_fees ?? raw.additionalFees),
      total: coerceNum(raw.total ?? raw.total_amount ?? raw.totalAmount),
      account_balance: accountBalance,
      subtotal_formatted: coerceStr(
        raw.subtotal_formatted ?? raw.sub_total_formatted,
      ),
      discount_formatted: coerceStr(
        raw.discount_formatted ?? raw.total_discount_formatted,
      ),
      tax_formatted: taxFormatted,
      total_formatted: coerceStr(
        raw.total_formatted ?? raw.total_amount_formatted,
      ),
      account_balance_formatted: coerceStr(
        raw.account_balance_formatted ??
          raw.accountBalanceFormatted ??
          clientRaw.account_balance_formatted,
      ),
    },
    client_view: mapInvoiceClientView(raw.client_view ?? raw.clientView),
    client_message: coerceStr(
      raw.client_message ?? raw.clientMessage ?? raw.message,
    ),
    contract_disclaimer: coerceStr(
      raw.client_disclaimer ??
        raw.clientDisclaimer ??
        raw.contract_disclaimer ??
        raw.disclaimer ??
        raw.terms,
    ),
  }
}
